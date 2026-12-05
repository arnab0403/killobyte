#!/usr/bin/env bash
set -Eeuo pipefail

docker=(sudo -n docker)
environment_file=/etc/killobyte/api.env
credentials_file=/etc/killobyte/google-oauth.json
upstream_file=/etc/killobyte/api-upstream.conf
release_root="$HOME/killobyte-releases"
image_repository=killobyte-api

# Stops the release at a failed gate without exposing production configuration.
fail() {
  printf 'Deployment failed: %s\n' "$*" >&2
  exit 1
}

# Publishes the upstream selection atomically so Nginx always sees a complete file.
write_upstream() {
  printf 'server 127.0.0.1:%s;\n' "$1" | sudo -n tee "$upstream_file.next" >/dev/null &&
    sudo -n mv -T "$upstream_file.next" "$upstream_file"
}

# Checks readiness and optionally proves the proxy is routing to the candidate port.
wait_for_health() {
  local url=$1 expected_port=${2:-} response deadline=$((SECONDS + 60))
  while (( SECONDS < deadline )); do
    if response=$(curl --fail --silent --max-time 2 --include "$url") \
      && [[ $response =~ ^HTTP/[^[:space:]]+\ 200[[:space:]] ]] \
      && [[ $response == *$'\r\n\r\n{"status":"ok"}' ]] \
      && [[ -z $expected_port || ${response,,} == *"x-killobyte-upstream: 127.0.0.1:$expected_port"$'\r\n'* ]]; then
      return 0
    fi
    sleep 1
  done
  return 1
}

# Restores the previous routing and image alias if the candidate fails before cutover completes.
rollback() {
  local result=$?
  if (( result == 0 || promoted == 1 )); then return; fi

  if (( proxy_touched == 1 )); then
    if ! write_upstream "$old_port" || ! sudo -n nginx -t || ! sudo -n nginx -s reload; then
      printf 'Could not restore the previous proxy route. Both releases are left available for recovery.\n' >&2
      return
    fi
    if [[ -n $old_container ]] && ! wait_for_health "http://127.0.0.1:5100/api/health" "$old_port"; then
      printf 'Could not verify the previous proxy route. Both releases are left available for recovery.\n' >&2
      return
    fi
  fi

  if [[ -n $candidate_id ]] || { (( candidate_attempted == 1 )) && "${docker[@]}" container inspect "$candidate" >/dev/null 2>&1; }; then
    "${docker[@]}" stop --time 30 "$candidate" >/dev/null || true
  fi
  if (( latest_moved == 1 )); then
    if [[ -n $previous_latest ]]; then
      "${docker[@]}" image tag "$previous_latest" "$image_repository:latest" || true
    else
      # The failed image remains available by its commit tag for diagnosis.
      "${docker[@]}" image rm "$image_repository:latest" >/dev/null || true
    fi
  fi
}

[[ ${RELEASE_SHA:-} =~ ^[0-9a-f]{40}$ ]] || fail "invalid release commit"
[[ ${RELEASE_ID:-} =~ ^[0-9]+-[0-9]+$ ]] || fail "invalid release directory"
cd "$release_root/$RELEASE_ID"
exec 9>"$release_root/.deploy.lock"
flock -n 9 || fail "another backend deployment is in progress"

sudo -n test -f "$environment_file" || fail "missing $environment_file"
sudo -n test -f "$credentials_file" || fail "missing $credentials_file"
sudo -n nginx -t
current_upstream=$(sudo -n cat "$upstream_file")
[[ $current_upstream =~ ^server\ 127\.0\.0\.1:(5001|5002)\;$ ]] || fail "unexpected Nginx upstream configuration"
old_port=${BASH_REMATCH[1]}
new_port=5001
if [[ $old_port == 5001 ]]; then new_port=5002; fi

# Identifies only a Killobyte API container that owns the previously routed port.
running_containers=$("${docker[@]}" ps --format '{{.ID}}\t{{.Image}}\t{{.Ports}}' --filter "label=org.killobyte.service=api")
old_container=$(awk -F '\t' -v binding="127.0.0.1:$old_port->5001/tcp" 'index($3, binding) { print $1 }' <<< "$running_containers")
if [[ -z $old_container ]]; then
  running_containers=$("${docker[@]}" ps --format '{{.ID}}\t{{.Image}}\t{{.Ports}}')
  old_container=$(awk -F '\t' -v binding=":$old_port->5001/tcp" '$2 ~ /^killobyte-api[:@]/ && index($3, binding) { print $1 }' <<< "$running_containers")
fi
[[ $old_container != *$'\n'* ]] || fail "multiple containers match the previous backend"

archive="killobyte-api-$RELEASE_SHA.tar.gz"
sha256sum --check --strict "$archive.sha256"
release_image="$image_repository:$RELEASE_SHA"
previous_latest=$("${docker[@]}" image inspect --format '{{.Id}}' "$image_repository:latest" 2>/dev/null || true)
"${docker[@]}" image load --input "$archive"
[[ $("${docker[@]}" image inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$release_image") == "$RELEASE_SHA" ]] \
  || fail "loaded image does not match the release commit"
[[ $("${docker[@]}" image inspect --format '{{.Os}}/{{.Architecture}}' "$release_image") == $("${docker[@]}" version --format '{{.Server.Os}}/{{.Server.Arch}}') ]] \
  || fail "image architecture does not match the server"

candidate="killobyte-api-$RELEASE_ID"
if "${docker[@]}" container inspect "$candidate" >/dev/null 2>&1; then
  fail "container name already exists for this release attempt"
fi
candidate_id=
candidate_attempted=0
latest_moved=0
proxy_touched=0
promoted=0
trap rollback EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM

"${docker[@]}" image tag "$release_image" "$image_repository:latest"
latest_moved=1
candidate_attempted=1
candidate_id=$("${docker[@]}" run --detach --pull never --init --restart unless-stopped \
  --name "$candidate" --label org.killobyte.service=api \
  --publish "127.0.0.1:$new_port:5001" \
  --env-file "$environment_file" --env PORT=5001 \
  --env GOOGLE_CREDENTIALS_FILE=/run/secrets/google-oauth.json \
  --mount "type=bind,source=$credentials_file,target=/run/secrets/google-oauth.json,readonly" \
  "$image_repository:latest")

wait_for_health "http://127.0.0.1:$new_port/api/health" || fail "candidate failed its direct health check"
proxy_touched=1
write_upstream "$new_port"
sudo -n nginx -t
sudo -n nginx -s reload
wait_for_health "http://127.0.0.1:5100/api/health" "$new_port" || fail "the proxy did not serve the healthy candidate"
if [[ -n ${FRONTEND_HEALTH_URL:-} ]]; then
  wait_for_health "$FRONTEND_HEALTH_URL" || fail "the frontend could not reach the backend"
fi

promoted=1
if [[ -n $old_container ]]; then
  "${docker[@]}" stop --time 30 "$old_container"
fi
printf 'Backend %s is healthy and serving traffic through port %s.\n' "$RELEASE_SHA" "$new_port"
