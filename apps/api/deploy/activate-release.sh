#!/usr/bin/env bash
set -Eeuo pipefail

# Simple replace-in-place release: remove the old container, start the new image,
# check health, and restart the previous image if the new one is unhealthy.
# Zero-downtime switching is planned work; see todo.md at the repository root.

docker=(sudo -n docker)
environment_file=/etc/killobyte/api.env
credentials_file=/etc/killobyte/google-oauth.json
release_root="$HOME/killobyte-releases"
image_repository=killobyte-api
container_name=killobyte-api
host_port=5001

# Stops the release at a failed gate without exposing production configuration.
fail() {
  printf 'Deployment failed: %s\n' "$*" >&2
  exit 1
}

# Waits up to 60 seconds for the given health URL to answer with {"status":"ok"}.
wait_for_health() {
  local url=$1 deadline=$((SECONDS + 60))
  while (( SECONDS < deadline )); do
    if [[ "$(curl --fail --silent --max-time 2 "$url" || true)" == '{"status":"ok"}' ]]; then
      return 0
    fi
    sleep 1
  done
  return 1
}

# Starts the API container from the given image on the fixed loopback port.
start_api_container() {
  "${docker[@]}" run --detach --pull never --init --restart unless-stopped \
    --name "$container_name" --label org.killobyte.service=api \
    --publish "127.0.0.1:$host_port:5001" \
    --env-file "$environment_file" --env PORT=5001 \
    --env GOOGLE_CREDENTIALS_FILE=/run/secrets/google-oauth.json \
    --mount "type=bind,source=$credentials_file,target=/run/secrets/google-oauth.json,readonly" \
    "$1" >/dev/null
}

# Removes every Killobyte API container, running or stopped, so the port and name are free.
remove_api_containers() {
  local container_ids
  container_ids=$("${docker[@]}" ps --all --quiet --filter "label=org.killobyte.service=api")
  if [[ -n $container_ids ]]; then
    # Word splitting is intended: one argument per container ID.
    # shellcheck disable=SC2086
    "${docker[@]}" rm --force $container_ids >/dev/null
  fi
}

# Puts the previous image back into service when the new release fails after the old container was removed.
restore_previous_release() {
  local result=$?
  if (( result == 0 || old_container_removed == 0 )); then return; fi

  printf 'Restoring the previous release.\n' >&2
  "${docker[@]}" logs --tail 50 "$container_name" >&2 2>&1 || true
  remove_api_containers || true

  if [[ -z $previous_image ]]; then
    printf 'No previous image exists to restore. The backend is not running.\n' >&2
    return
  fi
  if ! start_api_container "$previous_image" || ! wait_for_health "$health_url"; then
    printf 'The previous release did not become healthy. Manual recovery is needed.\n' >&2
    return
  fi
  "${docker[@]}" image tag "$previous_image" "$image_repository:latest" || true
  printf 'The previous release is running again.\n' >&2
}

[[ ${RELEASE_SHA:-} =~ ^[0-9a-f]{40}$ ]] || fail "invalid release commit"
[[ ${RELEASE_ID:-} =~ ^[0-9]+-[0-9]+$ ]] || fail "invalid release directory"
cd "$release_root/$RELEASE_ID"
exec 9>"$release_root/.deploy.lock"
flock -n 9 || fail "another backend deployment is in progress"

sudo -n test -f "$environment_file" || fail "missing $environment_file"
sudo -n test -f "$credentials_file" || fail "missing $credentials_file"
health_url="http://127.0.0.1:$host_port/api/health"

archive="killobyte-api-$RELEASE_SHA.tar.gz"
sha256sum --check --strict "$archive.sha256"
release_image="$image_repository:$RELEASE_SHA"
previous_image=$("${docker[@]}" image inspect --format '{{.Id}}' "$image_repository:latest" 2>/dev/null || true)
"${docker[@]}" image load --input "$archive"
[[ $("${docker[@]}" image inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$release_image") == "$RELEASE_SHA" ]] \
  || fail "loaded image does not match the release commit"
[[ $("${docker[@]}" image inspect --format '{{.Os}}/{{.Architecture}}' "$release_image") == $("${docker[@]}" version --format '{{.Server.Os}}/{{.Server.Arch}}') ]] \
  || fail "image architecture does not match the server"

old_container_removed=0
trap restore_previous_release EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM

remove_api_containers
old_container_removed=1
start_api_container "$release_image"
wait_for_health "$health_url" || fail "the new release failed its health check"
if [[ -n ${FRONTEND_HEALTH_URL:-} ]]; then
  wait_for_health "$FRONTEND_HEALTH_URL" || fail "the frontend could not reach the backend"
fi

"${docker[@]}" image tag "$release_image" "$image_repository:latest"
printf 'Backend %s is healthy and serving on port %s.\n' "$RELEASE_SHA" "$host_port"
