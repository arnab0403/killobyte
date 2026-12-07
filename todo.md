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

## Separate compressor service

Image compression currently runs inside the API process: the Drive job worker ([`image-compression.worker.ts`](apps/api/src/modules/image-compression/image-compression.worker.ts)) and the anonymous upload compressor ([`local-compression`](apps/api/src/modules/local-compression/)) both use `sharp` in the same Node process that serves sign-in, sessions and the gallery. A heavy batch can slow every other request, and the API and compression cannot be scaled separately.

**Goal:** compression runs in its own service, so the API stays responsive and compression capacity can grow on its own.

- [ ] Create a compressor app, for example `apps/compressor`, with its own `package.json`, Dockerfile and health check.
- [ ] Move the job worker there. It already claims jobs from MongoDB with leases (`claimNextJob`, `renewLease`), so the API only needs to keep enqueueing jobs.
- [ ] Decide whether anonymous uploads (`/api/local-compression`) also move to the compressor, or stay in the API and call it.
- [ ] Share the compression rules, types and Drive helpers between the API and the compressor instead of copying them, for example through a shared package.
- [ ] Give the compressor its own environment: `MONGODB_URI`, `DRIVE_TOKEN_KEY` and the Google OAuth credentials. It does not need `SESSION_SECRET` or `WEB_ORIGIN`.
- [ ] Make worker concurrency configurable, for example `COMPRESSOR_CONCURRENCY`, and set container CPU and memory limits.
- [ ] Add a build, test and deploy workflow for the compressor, alongside `backend-deploy.yml`.
- [ ] Confirm that running two or more compressor containers never processes the same image twice.
- [ ] Document the new service and its deployment in the README.

## Bulk compression of 1,000 images at once

The job API already accepts up to 1,000 images per job (`maxImagesPerJob` in [`image-compression.controller.ts`](apps/api/src/modules/image-compression/image-compression.controller.ts)), but the gallery loads Drive images 100 at a time, so selecting 1,000 means scrolling through ten pages and ticking each image.

**Goal:** a user can select and compress up to 1,000 images in one action and follow the job's progress reliably.

- [ ] Add a "Select all" option in the gallery that selects every image in the Drive listing, up to 1,000, not only the loaded page.
- [ ] Show the selected count and the 1,000 limit clearly, and explain what happens when a Drive has more images.
- [ ] Check that sending 1,000 images stays under the 2 MB request limit on `/api/image-compression/jobs`.
- [ ] Process images in parallel inside a job, with a limit, so 1,000 images finish in reasonable time. Depends on the separate compressor service.
- [ ] Keep the progress page fast for large jobs: avoid sending all 1,000 results on every poll.
- [ ] Handle Google Drive API rate limits with retries and backoff.
- [ ] Make sure a failed image does not stop the job, and that failed images can be retried on their own.
- [ ] Decide how bulk jobs count against plan quotas on the Payments page.
- [ ] Test a full 1,000-image job end to end on the production server size.
