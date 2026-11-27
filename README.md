# Killobyte

Killobyte is a Google Drive image optimizer in development. The goal is to help you connect your Drive, find large images, preview potential storage savings, and compress selected files so they take up less space.

The web app includes the Drive connection screen, gallery, compression settings, and activity views. The gallery and local compression preview use demo data. The Express workspace currently provides request logging and a health endpoint. Google sign-in, Drive file listing, and real image optimization still need to be implemented in that workspace or supplied by a compatible Drive backend.

## Repository structure

```text
killobyte/
├── apps/
│   ├── web/                     # @killobyte/web — Next.js frontend
│   │   ├── app/                 # Pages, layouts, and /api/drive route handlers
│   │   ├── components/          # UI for the landing page and workspace
│   │   ├── lib/                 # Drive proxy helpers and types
│   │   └── public/              # Static assets
│   └── api/                     # @killobyte/api — Express and TypeScript
│       ├── src/server.ts        # API entry point, Morgan, and GET /api/health
│       └── tsconfig.json        # Compiles src/ into dist/
├── docs/                        # Monorepo migration plan
├── package.json                 # Workspace discovery and root commands
└── package-lock.json            # Shared npm lockfile
```

The root `package.json` registers `apps/*` as npm workspaces. Each app declares its own dependencies and scripts in its `package.json`. One `npm install` at the root installs and links both apps. The root commands use `-w` to select a workspace by name, so `npm run dev:api` runs `npm run dev -w @killobyte/api`.

## How the apps communicate

The browser loads the Next.js app. For Drive status, image lists, and optimization requests, it calls Next.js routes under `/api/drive/*`. Next.js forwards those requests to the backend configured in `DRIVE_BACKEND_URL`. The Connect button starts sign-in by redirecting the browser to the backend's Google OAuth route.

The health check is the simplest way to see this connection. A request to Next.js at `/api/drive/health` is forwarded to Express at `/api/health`, which responds with `{"status":"ok"}`.

## Run locally

Use Node.js 24 and npm 11. Run these commands from the repository root.

1. Install dependencies for both workspaces.

   ```powershell
   npm install
   ```

2. Create `apps/web/.env.local` and set the backend URL.

   ```dotenv
   DRIVE_BACKEND_URL=http://localhost:5001
   ```

   Express defaults to port `5001`. If you set `PORT` in `apps/api/.env`, use that port in `DRIVE_BACKEND_URL` too.

3. Start Express in one terminal and Next.js in another.

   ```powershell
   # Terminal 1
   npm run dev:api
   ```

   ```powershell
   # Terminal 2
   npm run dev:web
   ```

4. Open the [web app](http://localhost:3000) and check the [health route through Next.js](http://localhost:3000/api/drive/health). You can also check [Express directly](http://localhost:5001/api/health).

## Build and check

| Command from the repo root | What it does |
| --- | --- |
| `npm run lint` | Lints the Next.js workspace. |
| `npm run typecheck -w @killobyte/api` | Checks the API's TypeScript. |
| `npm run build` | Builds the Next.js app. |
| `npm run start -w @killobyte/web` | Starts the built Next.js app. |
| `npm run build:api` | Compiles the Express API into `apps/api/dist/`. |
| `npm run start:api` | Starts the compiled Express server. Run `build:api` first. |
