# Killobyte

Killobyte is a Google Drive image optimizer in development. The goal is to help you connect your Drive, find large images, preview potential storage savings, and compress selected files so they take up less space.

The web app includes Google sign-in, a Drive gallery, local image compression, and activity views. The Express workspace provides Google sign-in sessions, Drive image listing, image compression, request logging, and a health endpoint.

## Repository structure

```text
killobyte/
├── apps/
│   ├── web/                     # @killobyte/web — Next.js frontend
│   │   ├── app/                 # Pages, layouts, and auth and Drive route handlers
│   │   ├── components/          # UI for the landing page and workspace
│   │   ├── lib/                 # Drive proxy helpers and types
│   │   └── public/              # Static assets
│   └── api/                     # @killobyte/api — Express and TypeScript
│       ├── src/server.ts        # API entry point, Morgan, and GET /api/health
│       ├── src/modules/auth/    # Google sign-in and session routes
│       ├── src/modules/image/   # Drive image list routes
│       ├── src/modules/image-compression/ # Compresses images and saves copies to Drive
│       └── tsconfig.json        # Compiles src/ into dist/
├── docs/                        # Monorepo migration plan
├── package.json                 # Workspace discovery and root commands
└── package-lock.json            # Shared npm lockfile
```

The root `package.json` registers `apps/*` as npm workspaces. Each app declares its own dependencies and scripts in its `package.json`. One `npm install` at the root installs and links both apps. The root commands use `-w` to select a workspace by name, so `npm run dev:api` runs `npm run dev -w @killobyte/api`.

## How the apps communicate

The browser loads the Next.js app. For Drive status, image lists, and optimization requests, it calls Next.js routes under `/api/drive/*`. Next.js forwards those requests to the backend configured in `DRIVE_BACKEND_URL`. Google sign-in uses `/api/auth/*` through Next.js. Express verifies the Google identity and sets an `HttpOnly` session cookie so each browser restores its own sign-in.

The health check is the simplest way to see this connection. A request to Next.js at `/api/drive/health` is forwarded to Express at `/api/health`, which responds with `{"status":"ok"}`.

## Run locally

Use Node.js 24 and npm 11. Run these commands from the repository root.

1. Install dependencies for both workspaces.

   ```powershell
   npm install
   ```

2. Configure `apps/api/.env` using `apps/api/.env.example`, and set the web backend URL in `apps/web/.env.local`.

   ```dotenv
   DRIVE_BACKEND_URL=http://localhost:5001
   ```

   Express defaults to port `5001`. If you set `PORT` in `apps/api/.env`, use that port in `DRIVE_BACKEND_URL` too.

3. Start MongoDB, Express, and Next.js. If no MongoDB server is installed, `npm run dev:mongo -w @killobyte/api` starts a disposable local database in another terminal.

   ```powershell
   # Terminal 1
   npm run dev:api
   ```

   ```powershell
   # Terminal 2
   npm run dev:web
   ```

4. Open the [web app](http://localhost:3000) and check the [health route through Next.js](http://localhost:3000/api/drive/health). You can also check [Express directly](http://localhost:5001/api/health).

## Configure Google sign-in

1. In Google Cloud, create a **Web application** OAuth client and add `http://localhost:3000/api/auth/google/callback` as an authorized redirect URI. For an external app in testing, add the Google accounts you want to use as test users.
2. Download the OAuth client JSON to `apps/api/credential.json`. Keep this file out of Git.
3. Start both apps and open [the sign-in page](http://localhost:3000/connect). Choose **Continue with Google**. When you return, the page shows the signed-in account and an option to sign out.

If your ports differ, set `WEB_ORIGIN` and `GOOGLE_REDIRECT_URI` in `apps/api/.env` and `AUTH_BACKEND_URL` in `apps/web/.env.local`. Register the same callback URI in Google Cloud. Sign-in requests Google identity details only.

To show images on [the gallery page](http://localhost:3000/gallery), enable the **Google Drive API** in Google Cloud and add the `https://www.googleapis.com/auth/drive.readonly` and `https://www.googleapis.com/auth/drive.file` scopes to the consent screen. Then choose **Connect Google Drive** on the gallery. The stored refresh token renews short-lived access tokens automatically. The gallery loads up to 50 eligible images at a time and shows Google's thumbnails without downloading the original files.

To compress images, select them in the gallery and choose **Compress**. The web app sends the selection to `POST /api/drive/image-compression/jobs`. Express queues the job in MongoDB and returns its ID. The progress page polls `GET /api/jobs/:jobId` and can reopen the same job after a refresh. The API's background worker saves smaller JPEG copies to the `optimise` folder in your Drive and leaves the originals unchanged. The start request requires a signed-in session and an `Origin` matching `WEB_ORIGIN`. Drive grants stay encrypted in per-user MongoDB records; if access expires, reconnect and retry the remaining images.

## Local compression allowance and visitor counts

Anonymous visitors and signed-in free accounts share 10 successful local-upload compressions per IP address. Google Drive compression does not use this allowance. Failed local uploads do not use a slot. After the tenth successful local upload, the API returns a free-limit error and the local-upload UI links to the plans page. New accounts default to `free`; an account with `plan: "premium"` in its MongoDB `users` record bypasses the local limit. Checkout and automatic plan activation are not implemented yet.

Mongoose stores one `freeCompressionUsage` document per IP with its success count and short-lived reservations for concurrent requests. It stores one `visitorIps` document per distinct visitor IP; counting those documents gives the unique visitor count. The browser records a visit from each page load, including pages that do not compress images. These IP records do not expire automatically.

In production, configure `TRUSTED_CLIENT_IP_HEADER` for the web app with a header that your ingress sets to the real client address. The web proxy refuses visitor and local-quota requests when it cannot read that trusted header.

Set `WEB_PROXY_SHARED_SECRET` to the same random value in the Next.js production environment and the Express environment (`/etc/killobyte/api.env` for the Ubuntu deployment). Generate it with `openssl rand -hex 32` and use HTTPS in `DRIVE_BACKEND_URL` when the API is on a separate server. When rolling out this setting, deploy the updated web app with the secret before enabling the secret on the updated API. Express uses the forwarded address only when the credential matches. Direct requests without proxy headers use the connection IP.

## Build and check

| Command from the repo root | What it does |
| --- | --- |
| `npm run lint` | Lints the Next.js workspace. |
| `npm run typecheck -w @killobyte/api` | Checks the API's TypeScript. |
| `npm run build` | Builds the Next.js app. |
| `npm run start -w @killobyte/web` | Starts the built Next.js app. |
| `npm run build:api` | Compiles the Express API into `apps/api/dist/`. |
| `npm run start:api` | Starts the compiled Express server. Run `build:api` first. |
