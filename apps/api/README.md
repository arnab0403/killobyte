# Killobyte API

## Local setup

1. Run `npm install` from the repository root.
2. Copy `.env.example` to `apps/api/.env` and set `MONGODB_URI`, `SESSION_SECRET`, `DRIVE_TOKEN_KEY`, and the Google OAuth credential file path. Keep credentials out of Git.
3. Set `DRIVE_BACKEND_URL=http://localhost:5001` in `apps/web/.env.local`.
4. Run `npm run dev:api` and `npm run dev:web` from the repository root.

The Google Web OAuth redirect URI must be `http://localhost:3000/api/auth/google/callback` for the default local setup. The API connects to MongoDB and creates its indexes before it starts listening. A stable `SESSION_SECRET` keeps encrypted MongoDB sessions and signed login tokens usable across restarts.

## User journey

Google sign-in creates or updates the `users` record with the verified account ID, name, email, and avatar. Only after that write succeeds, the API sets an HTTP-only JWT cookie bound to the stored session. Private requests validate both cookies and reload the user's profile from MongoDB, so a refresh shows current account data. The dashboard then asks for Drive permission. Drive grants are stored per user in MongoDB, encrypted with `DRIVE_TOKEN_KEY`. The gallery sends only selected image IDs to the API. The API saves smaller JPEG copies in its managed `optimise` folder and leaves original files unchanged.

The `imagesOptimized` total counts unique original image IDs that received a saved copy. `totalBytesSaved` adds each original size minus its current optimized-copy size. These figures describe optimized copies; they do not claim that Drive quota was freed. Anonymous local uploads do not affect account totals.

## Checks

- `npm run typecheck --workspace @killobyte/api`
- `npm run build --workspace @killobyte/api`
- `npm run test:integration --workspace @killobyte/api` uses a disposable local MongoDB database by default. Set `TEST_MONGODB_URI` only for an explicitly disposable test MongoDB server.
- `npm run test:auth --workspace @killobyte/api` checks JWT integrity, expiry, and payload contents.
- `npm run test:drive-credential --workspace @killobyte/api` checks Drive credential encryption and revocation handling.
- `npm run test:image-pagination --workspace @killobyte/api` checks gallery cursors and page filling against a simulated Drive.
- `npm run test:auth:integration --workspace @killobyte/api` checks login cookies, fresh MongoDB profile reads, invalid tokens, and logout in a disposable database.
- `npm run lint --workspace @killobyte/web`
- `npm run build --workspace @killobyte/web`

With both services running, `test:smoke` checks a seeded signed-in session through the web proxy. Run it only with `MONGODB_DB_NAME` set to an isolated name beginning with `killobyte_smoke_`. It creates and removes its own test account and result records.

## Ubuntu deployment

Pushes to `main` deploy automatically after Backend CI passes. The deploy workflow uses the tested commit and skips uploading it if a newer commit has reached `main`. To start a manual release, run **Deploy backend to Ubuntu** with `main` selected and choose the Ubuntu server's architecture. Manual releases run Backend CI before packaging.

The workflow builds and smoke-tests a Linux image, then uploads the compressed image and SHA-256 checksum over SSH. `appleboy/ssh-action` runs `deploy/activate-release.sh` on the server.

### GitHub Actions settings

- Secret `DEPLOY_SSH_PRIVATE_KEY` contains the private key for the deploy account. Add the corresponding public key to that account's `~/.ssh/authorized_keys` on Ubuntu.
- Secret `DEPLOY_HOST` contains the Ubuntu host name or IP. Secrets `DEPLOY_USER` (default `ubuntu`) and `DEPLOY_PORT` (default `22`) are optional.
- Optional repository variable `DEPLOY_ARCHITECTURE` sets the automatic build target. The default is `amd64` for an `x86_64` server. Set it to `arm64` for `aarch64`.
- Secret `DEPLOY_HOST_FINGERPRINT` contains the SHA-256 fingerprint of the server's SSH host key. Read it from a trusted Ubuntu console with `sudo ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`.
- Optional variable `DEPLOY_WEB_HEALTH_URL` can point to `https://your-frontend.example/api/drive/health` to check the frontend before the old container is stopped.

### One-time Ubuntu setup

1. Install Docker, Nginx, and curl. The deploy account needs non-interactive `sudo` for Docker, the Nginx configuration update, and the Nginx test and reload commands. It must be able to write to `~/killobyte-releases/`.
2. Put the production environment in `/etc/killobyte/api.env` and the Google OAuth JSON in `/etc/killobyte/google-oauth.json`. Keep `SESSION_SECRET` and `DRIVE_TOKEN_KEY` stable across releases. The OAuth file must be readable by the container's `node` user (UID 1000 on a standard Docker installation). The release script sets `PORT=5001` and mounts the JSON at `/run/secrets/google-oauth.json`. Set `MONGODB_URI` to an address reachable from inside the container.
3. Create `/etc/killobyte/api-upstream.conf` with the single line `server 127.0.0.1:5001;` for a first deployment. If migrating an existing `killobyte-api` container, use its currently published port, either `5001` or `5002`.
4. Add the following Nginx configuration under `/etc/nginx/conf.d/killobyte-api.conf`, then validate with `sudo nginx -t` and reload Nginx.

```nginx
upstream killobyte_api {
    include /etc/killobyte/api-upstream.conf;
}

server {
    listen 127.0.0.1:5100;

    location / {
        proxy_pass http://killobyte_api;
        add_header X-Killobyte-Upstream $upstream_addr always;
    }
}
```

Set the frontend's server-side `DRIVE_BACKEND_URL` to `http://127.0.0.1:5100` when Next.js runs directly on the same host. A frontend running elsewhere needs its own reachable, secured route to the proxy.

Each release starts `killobyte-api:latest` on the spare loopback port. The script checks the candidate directly, switches Nginx, and checks that the proxy is serving the candidate before stopping the previous container. For a manual rollback after a successful release, start the retained previous container, check its direct health, change the upstream line to its port, validate and reload Nginx, then stop the newer container. Tag the restored image as `killobyte-api:latest`. Uploaded archives remain under `~/killobyte-releases/`.
