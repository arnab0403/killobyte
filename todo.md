# To do

## Bugs to investigate

- [ ] **Sign out does not work.** Check what happens when the user signs out: whether the session cookie is cleared, whether the logout API request succeeds, and whether the app redirects back to sign-in.
- [ ] **Image optimization does not work.** Check where it fails: the optimize request from the web app, the backend's Drive access, the image processing, or saving the result.

## Zero-downtime backend deploys

The backend currently deploys the simple way, in [`apps/api/deploy/activate-release.sh`](apps/api/deploy/activate-release.sh):

1. Remove the old container.
2. Start the new image on `127.0.0.1:5001`.
3. Check `/api/health`.
4. If the check fails, start the previous image again.

The API is down for a few seconds on every deploy, and for longer when a release fails and the previous image has to start again.

**Goal:** the old container keeps serving until the new one is proven healthy.

- [ ] Install Nginx on the Ubuntu server and proxy the API on a fixed port, such as `127.0.0.1:5100`.
- [ ] Keep the active upstream in `/etc/killobyte/api-upstream.conf` and include it from the Nginx config.
- [ ] Start each new release on the spare port (`5001` or `5002`) while the old container keeps running.
- [ ] Health-check the new container directly, then switch the upstream and run `nginx -t` and `nginx -s reload`.
- [ ] Confirm that the proxy serves the new container, for example through an `X-Killobyte-Upstream` response header, before stopping the old container.
- [ ] On failure, keep the old container serving and remove the new one.
- [ ] Point the frontend's `DRIVE_BACKEND_URL` at the Nginx port.
- [ ] Give the deploy account non-interactive `sudo` for `nginx -t`, `nginx -s reload`, and writing the upstream file.
- [ ] Update the deployment section of `apps/api/README.md`.

The Nginx-based version of the script is in Git history (commit `1d1fc6b`) and can be used as the starting point.
