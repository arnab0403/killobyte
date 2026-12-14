# Killobyte compressor

A stateless service that turns one image into a smaller JPEG. It runs on the home server and is reached by the Oracle API only, over the WireGuard tunnel (`10.77.0.2:6001`).

It has no database, Google credentials, sessions or disk storage. Every image exists only in memory for the length of one request.

## API

### `POST /v1/compress`

Request:

- `Authorization: Bearer <COMPRESSOR_SECRET>`
- `Content-Type: image/jpeg`, `image/png`, `image/webp` or `image/tiff`
- `X-Request-Id`: optional, up to 64 letters, digits, `_` or `-`; echoed back and logged
- Body: the original image bytes, at most 50 MB

Responses:

| Status | Body | Meaning for the API |
|---|---|---|
| `200` | JPEG bytes, with `X-Original-Bytes` and `X-Output-Bytes` headers | Save the copy |
| `400` `InvalidRequest` | JSON | Bug in the caller: missing body or unsupported `Content-Type` |
| `401` `Unauthorized` | JSON | Wrong or missing secret: configuration error, do not retry |
| `413` `ImageTooLarge` | JSON | Over 50 MB: final failure for this image |
| `422` `UnsupportedFormat`, `CorruptImage`, `ImageTooLarge`, `NotSmaller` | JSON | Final failure for this image |
| `503` `CompressorBusy` | JSON, with `Retry-After` | Every slot is busy: retry later |
| `500` `CompressorError` | JSON | Unexpected error: retry later |

A connection error or timeout means the compressor is offline: the API should retry later and must not mark the image as failed.

Every JSON error has the shape `{ "error": "<code>", "message": "<text>" }`.

### `GET /health`

Returns `{ "status": "ok", "activeCompressions": 0, "maxCompressions": 4 }`. It needs no secret and reveals no image data.

## Settings

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `COMPRESSOR_SECRET` | Yes | | Shared with the API. At least 32 characters: `openssl rand -base64 32` |
| `COMPRESSOR_CONCURRENCY` | No | CPU cores | Images compressed at the same time |
| `PORT` | No | `6001` | Listening port |
| `HOST` | No | `127.0.0.1` (`0.0.0.0` in the Docker image) | Listening address |

The service refuses to start when a setting is invalid.

## Local development

1. Run `npm install` from the repository root.
2. Copy `.env.example` to `apps/compressor/.env` and set `COMPRESSOR_SECRET`.
3. Run `npm run dev:compressor` from the repository root.

## Checks

- `npm run typecheck --workspace @killobyte/compressor`
- `npm run test --workspace @killobyte/compressor` runs the real routes on a random port: success, every refusal, the secret check and the busy answer.
- `npm run build --workspace @killobyte/compressor`

## Deployment on the home server

This assumes the WireGuard tunnel is up and Docker waits for it (`/etc/systemd/system/docker.service.d/after-wireguard.conf`), so the container can bind to `10.77.0.2` at boot.

1. Put the settings in `/etc/killobyte/compressor.env`, readable by root only:

   ```bash
   sudo mkdir -p /etc/killobyte
   sudo sh -c 'umask 077; printf "COMPRESSOR_SECRET=%s\n" "$(openssl rand -base64 32)" > /etc/killobyte/compressor.env'
   ```

   Put the same value in `COMPRESSOR_SECRET` in `/etc/killobyte/api.env` on the Oracle server.

2. Build the image from the repository root:

   ```bash
   docker build -f apps/compressor/Dockerfile -t killobyte-compressor:latest .
   ```

3. Start it, published on the tunnel IP only, with CPU and memory limits:

   ```bash
   docker run -d --name killobyte-compressor --restart unless-stopped --init \
     --publish 10.77.0.2:6001:6001 \
     --env-file /etc/killobyte/compressor.env \
     --cpus 4 --memory 3g \
     killobyte-compressor:latest
   ```

   Set `--cpus` to the cores you want to give it, and `COMPRESSOR_CONCURRENCY` to the same number or lower. Each slot can hold a 50 MB original and its decoded pixels, so allow roughly 600 MB of memory per slot for very large images.

4. From the Oracle server, check that it answers:

   ```bash
   curl -s http://10.77.0.2:6001/health
   ```

To update: pull the repository, build the image again, then `docker rm -f killobyte-compressor` and repeat step 3.
