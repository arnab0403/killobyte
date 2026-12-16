# Killobyte API

## Local setup

1. Run `npm install` from the repository root.
2. Copy `.env.example` to `apps/api/.env` and set `MONGODB_URI`, `SESSION_SECRET`, `DRIVE_TOKEN_KEY`, and the Google OAuth credential file path. Keep credentials out of Git.
3. Set `DRIVE_BACKEND_URL=http://localhost:5001` in `apps/web/.env.local`.
4. Run `npm run dev:api` and `npm run dev:web` from the repository root.

If MongoDB is not installed locally, `npm run dev:mongo -w @killobyte/api` starts a disposable server on port 27017 for development. Stop it with Ctrl+C; its data is then removed.

The Google Web OAuth redirect URI must be `http://localhost:3000/api/auth/google/callback` for the default local setup. The API connects to MongoDB and creates its indexes before it starts listening. A stable `SESSION_SECRET` keeps encrypted MongoDB sessions and signed login tokens usable across restarts.

## User journey

Google sign-in creates or updates the `users` record with the verified account ID, name, email, and avatar. Only after that write succeeds, the API sets an HTTP-only JWT cookie bound to the stored session. Private requests validate both cookies and reload the user's profile from MongoDB, so a refresh shows current account data. The dashboard then asks for Drive permission. Drive grants are stored per user in MongoDB, encrypted with `DRIVE_TOKEN_KEY`. The gallery sends only selected image IDs to the API. The API saves smaller JPEG copies in its managed `optimise` folder and leaves original files unchanged.

The `imagesOptimized` total counts unique original image IDs that received a saved copy. `totalBytesSaved` adds each original size minus its current optimized-copy size. These figures describe optimized copies; they do not claim that Drive quota was freed. Anonymous local uploads do not affect account totals.

Local uploads have a lifetime allowance of 10 successful images per IP address; Google Drive compression does not use this allowance. Mongoose manages `freeCompressionUsage` and `visitorIps` collections alongside the existing native MongoDB repositories. A local upload reserves a free slot before processing, releases it on failure, and counts it on success. New user records have `plan: "free"`; existing records without a plan are treated as free. `plan: "premium"` bypasses the local limit, but the current Payments page does not activate plans.

For production visitor tracking and local upload limits, set `TRUSTED_CLIENT_IP_HEADER=x-forwarded-for` on the Vercel web project. Set `WEB_PROXY_SHARED_SECRET` to the same long random value in the Vercel web project and `/etc/killobyte/api.env`, then redeploy the web project and recreate the API container. The web proxy sends the client IP only after reading that trusted ingress header; the API accepts it only with the matching secret. Without these settings, visitor and free-usage requests return `ClientIpUnavailable` rather than recording the Docker gateway address. An existing `172.17.0.1` visitor document is historical data and will not split into individual visitors automatically.

Each visit is also counted in `dailyVisits`, with one record per IP address per day, and a signed-in visit saves the address as `lastIp` on the account. `uploadCompressionUsage` totals the sizes of device uploads per day, by account when signed in and by IP address otherwise. Both use India calendar days, while the free limit still resets at midnight UTC. MongoDB deletes the IP-only records after 90 days. When deleting an account, delete its `uploadCompressionUsage` records (by `userId`) too.

### Where images are compressed

`COMPRESSOR_MODE` chooses where Drive jobs and anonymous uploads are compressed. `local`, the default, uses sharp in this process. `remote` sends each image to the home compressor ([`apps/compressor`](../compressor/README.md)) over the WireGuard tunnel. Drive downloads and uploads, job progress and totals stay in this API either way.

For `remote`, set these in `/etc/killobyte/api.env` and recreate the API container:

- `COMPRESSOR_MODE=remote`
- `COMPRESSOR_URL=http://10.77.0.2:6001`
- `COMPRESSOR_SECRET`, the same value as in `/etc/killobyte/compressor.env` on the home server
- `COMPRESSOR_TIMEOUT_MS`, optional, default `60000`

The API refuses to start when these are missing or invalid. When the compressor is busy, the API waits and retries up to three times. When it is still busy, offline, or rejects the secret, the visitor gets `503 CompressorBusy` or `503 CompressorUnavailable` and keeps the free upload. An image the compressor refuses, for example because a copy would not be smaller, gets `422 CompressionFailed` as before.

A Drive job never fails an image because the compressor is unavailable. The worker puts the job back in the queue and tries the same image again after 5 seconds when the compressor is busy, or 30 seconds when it is offline. Meanwhile the progress page shows "Waiting for the compressor. Compression will continue automatically." The notice clears when the next image is saved. To go back, set `COMPRESSOR_MODE=local` and recreate the container.

## Checks

- `npm run typecheck --workspace @killobyte/api`
- `npm run build --workspace @killobyte/api`
- `npm run test:integration --workspace @killobyte/api` uses a disposable local MongoDB database by default. Set `TEST_MONGODB_URI` only for an explicitly disposable test MongoDB server.
- `npm run test:auth --workspace @killobyte/api` checks JWT integrity, expiry, and payload contents.
- `npm run test:ip-usage --workspace @killobyte/api` checks unique and daily visitors, account IP addresses, upload size totals, concurrent quota reservations, the tenth-image cap, and premium bypass with a disposable database.
- `npm run test:beta-request --workspace @killobyte/api` checks the beta one-time code flow with a fake Resend: wrong codes send nothing, a right code sends the confirmation and admin emails once, the resend, attempt and per-IP limits hold, and giving access needs the admin secret and sends the right email once.
- `npm run test:drive-credential --workspace @killobyte/api` checks Drive credential encryption and revocation handling.
- `npm run test:compressor-client --workspace @killobyte/api` checks how the API reads every answer from the home compressor (copy, refusal, busy, wrong secret, offline, timeout), local mode, and settings validation, against a stand-in compressor.
- `npm run test:image-pagination --workspace @killobyte/api` checks gallery cursors and page filling against a simulated Drive.
- `npm run test:auth:integration --workspace @killobyte/api` checks login cookies, fresh MongoDB profile reads, invalid tokens, and logout in a disposable database.
- `npm run lint --workspace @killobyte/web`
- `npm run build --workspace @killobyte/web`

With both services running, `test:smoke` checks a seeded signed-in session through the web proxy. Run it only with `MONGODB_DB_NAME` set to an isolated name beginning with `killobyte_smoke_`. It creates and removes its own test account and result records.

## Ubuntu deployment

One workflow, **CI/CD** (`.github/workflows/ci-cd.yml`), builds and tests the backend and compressor on every pull request and every push to `main`. Pull requests stop there; they never deploy. Pushes to `main` deploy automatically once those checks pass in the same run, using the tested commit, and skip uploading it if a newer commit has reached `main`. To start a manual release, run **CI/CD** with `main` selected and choose the Ubuntu server's architecture; it runs the same checks before packaging.

The workflow builds and smoke-tests a Linux image, then uploads the compressed image and SHA-256 checksum over SSH. `appleboy/ssh-action` runs `deploy/activate-release.sh` on the server.

### GitHub Actions settings

- Secret `DEPLOY_SSH_PRIVATE_KEY` contains the private key for the deploy account. Add the corresponding public key to that account's `~/.ssh/authorized_keys` on Ubuntu.
- Secret `DEPLOY_HOST` contains the Ubuntu host name or IP. Secrets `DEPLOY_USER` (default `ubuntu`) and `DEPLOY_PORT` (default `22`) are optional.
- Optional repository variable `DEPLOY_ARCHITECTURE` sets the automatic build target. The default is `amd64` for an `x86_64` server. Set it to `arm64` for `aarch64`.
- Secret `DEPLOY_HOST_FINGERPRINT` contains the SHA-256 fingerprint of the server's SSH host key. Read it from a trusted Ubuntu console with `sudo ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`.
- Optional variable `DEPLOY_WEB_HEALTH_URL` can point to `https://your-frontend.example/api/drive/health` to check that the frontend reaches the new backend. A failed check restores the previous release.

### One-time Ubuntu setup

1. Install Docker and curl. The deploy account needs non-interactive `sudo` for Docker and for reading `/etc/killobyte/`. It must be able to write to `~/killobyte-releases/`.
2. Put the production environment in `/etc/killobyte/api.env`, including `RESEND_API_KEY` and `ADMIN_EMAIL` for the beta sign-up emails, `ADMIN_API_SECRET` for giving beta access from the admin dashboard (the sender domain `killobyte.in` must be verified in Resend) and the Google OAuth JSON in `/etc/killobyte/google-oauth.json`. Keep `SESSION_SECRET` and `DRIVE_TOKEN_KEY` stable across releases. The OAuth file must be readable by the container's `node` user (UID 1000 on a standard Docker installation). The release script sets `PORT=5001` and mounts the JSON at `/run/secrets/google-oauth.json`. Set `MONGODB_URI` to an address reachable from inside the container.

Set the frontend's server-side `DRIVE_BACKEND_URL` to `http://127.0.0.1:5001` when Next.js runs directly on the same host. A frontend running elsewhere needs its own reachable, secured route to the backend.

### How a release is activated

Each release replaces the running backend in place, so the API is briefly unavailable while the new container starts:

1. Remove the current `killobyte-api` container.
2. Start the new image as `killobyte-api` on `127.0.0.1:5001`.
3. Check `/api/health`, and the frontend health URL if configured.
4. On success, tag the new image as `killobyte-api:latest`. On failure, remove the new container and start the previous `killobyte-api:latest` image again.

Uploaded archives remain under `~/killobyte-releases/`, and earlier images stay tagged by commit for manual rollback. Zero-downtime switching through Nginx is planned in [`todo.md`](../../todo.md).
