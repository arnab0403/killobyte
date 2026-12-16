# Killobyte

Killobyte is a Google Drive image optimizer. You sign in with Google, connect your Drive, pick large images, and Killobyte saves smaller JPEG copies of them in a Drive folder called `optimise`. Your original files are never changed.

The project is a **monorepo**: one Git repository that holds two apps.

| App | Folder | Technology | What it does |
| --- | --- | --- | --- |
| Web (frontend) | `apps/web` | Next.js 16, React 19, Tailwind CSS 4 | The pages you see in the browser. |
| API (backend) | `apps/api` | Express 5, TypeScript, MongoDB, Sharp | Sign-in sessions, Drive access, image compression, and the database. |

A separate, private dashboard for the people who run Killobyte lives in `admin/`. It is installed and run on its own; see [admin/README.md](admin/README.md).

This guide takes you from an empty machine to a running app. If you have never set up a Node.js project before, follow every step in order.

## Contents

1. [How the project works](#how-the-project-works)
2. [Folder structure](#folder-structure)
3. [Step 1: Install the tools](#step-1-install-the-tools)
4. [Step 2: Get the code and install packages](#step-2-get-the-code-and-install-packages)
5. [Step 3: Set up MongoDB](#step-3-set-up-mongodb)
6. [Step 4: Set up Google Cloud](#step-4-set-up-google-cloud)
7. [Step 5: Create the environment files](#step-5-create-the-environment-files)
8. [Step 6: Run the app](#step-6-run-the-app)
9. [Troubleshooting](#troubleshooting)
10. [Useful commands](#useful-commands)
11. [Contribution rules: branches, commits, and pull requests](#contribution-rules-branches-commits-and-pull-requests)
12. [Production notes](#production-notes)

## How the project works

```text
 Browser  ──►  Next.js web app (port 3000)  ──►  Express API (port 5001)  ──►  MongoDB (port 27017)
                 apps/web                          apps/api                    users, sessions, jobs
                                                       │
                                                       └──►  Google (sign-in and Google Drive)
```

- The browser only talks to the **web app**. The web app forwards requests under `/api/auth/*`, `/api/drive/*`, and `/api/jobs/*` to the **API**, using the address in `DRIVE_BACKEND_URL`.
- The API signs users in with Google and keeps their session in an `HttpOnly` cookie.
- When a user connects Drive, Google gives the API a **refresh token**. The API encrypts it with `DRIVE_TOKEN_KEY` and stores it in MongoDB. Later it uses that token to read images and upload compressed copies.
- Compression runs as a **job**: the API queues it in MongoDB, a background worker processes the images, and the web app shows progress.

The user journey is: **Google sign-in → connect Google Drive → choose images → optimize → see results**. Users who skip the Drive step land on the dashboard, which always shows a **Connect Drive** button.

## Folder structure

```text
killobyte-frontend/
├── apps/
│   ├── web/                          # @killobyte/web — Next.js frontend
│   │   ├── app/                      # Pages and routes (Next.js App Router)
│   │   │   ├── (auth)/connect/       # Sign-in page
│   │   │   ├── (workspace)/          # Signed-in pages: dashboard, gallery, compressor, activity
│   │   │   ├── api/                  # Route handlers that forward requests to the Express API
│   │   │   ├── privacy/ terms/ payments/
│   │   │   └── globals.css           # Design system: colors, fonts, spacing (do not edit)
│   │   ├── components/               # UI, grouped by feature (gallery/, dashboard/, landing/, ...)
│   │   ├── lib/api/                  # Every frontend call to the API lives here
│   │   ├── public/                   # Images and static files
│   │   └── .env.example              # Template for apps/web/.env.local
│   │
│   └── api/                          # @killobyte/api — Express backend
│       ├── src/
│       │   ├── server.ts             # Entry point: connects MongoDB, then starts the server
│       │   └── modules/              # One folder per feature
│       │       ├── auth/             # Google sign-in, sessions, tokens
│       │       ├── drive-credential/ # Encrypts and stores Drive refresh tokens
│       │       ├── image/            # Lists Drive images for the gallery
│       │       ├── image-compression/# Compression jobs and the background worker
│       │       ├── local-compression/# Compresses images uploaded from the landing page
│       │       ├── ip-usage/         # Free-upload limit and visitor counts
│       │       ├── beta-request/     # Beta sign-up: emailed one-time code, verification
│       │       ├── email/            # Sends email through Resend, fills email templates
│       │       ├── database/         # MongoDB connection
│       │       └── ...
│       ├── test/                     # API tests
│       ├── scripts/dev-mongo.cjs     # Starts a temporary MongoDB for development
│       ├── email-template/           # HTML and plain-text email templates ({{placeholders}})
│       ├── deploy/                   # Production release script
│       └── .env.example              # Template for apps/api/.env
│
├── docs/                             # Planning documents
├── .github/workflows/                # CI and deployment pipelines
├── AGENTS.md                         # Coding rules for this repo (read it before contributing)
└── package.json                      # Root scripts and npm workspace settings
```

Each backend module follows the same pattern:

| File | Responsibility |
| --- | --- |
| `*.routes.ts` / `*.controller.ts` | HTTP routes and request validation |
| `*.service.ts` | Business rules |
| `*.repository.ts` | Database and Google API access |
| `*.types.ts` | TypeScript types |

The root `package.json` registers `apps/*` as **npm workspaces**. That means a single `npm install` at the root installs packages for both apps, and root scripts such as `npm run dev:api` run a script inside one app.

## Step 1: Install the tools

Install these once on your machine.

| Tool | Version | Download | Check it works |
| --- | --- | --- | --- |
| Node.js | 24 (LTS) | [nodejs.org](https://nodejs.org/) | `node -v` shows `v24.x.x` |
| npm | 11 | Comes with Node.js. Update with `npm install -g npm@11` | `npm -v` shows `11.x.x` |
| Git | Latest | [git-scm.com](https://git-scm.com/) | `git --version` |
| Code editor | Any | [VS Code](https://code.visualstudio.com/) is recommended | — |

You also need a **Google account** for Google Cloud and for signing in to the app.

> **Tip:** Run every command in this guide from the **root folder of the project** (the folder that contains `apps/` and `package.json`) unless the step says otherwise.

## Step 2: Get the code and install packages

```bash
git clone https://github.com/arnab0403/killobyte-frontend.git
cd killobyte-frontend
npm install
```

`npm install` downloads the packages for both apps into `node_modules/`. It can take a few minutes the first time.

## Step 3: Set up MongoDB

The API stores users, sessions, Drive credentials, and compression jobs in **MongoDB**. It will not start without a database. Choose **one** option.

### Option A: Temporary database (easiest, good for a first run)

The project includes a script that starts a throwaway MongoDB server. Nothing to install.

```bash
npm run dev:mongo -w @killobyte/api
```

Keep this terminal open. When you see `Local MongoDB ready at mongodb://127.0.0.1:27017/`, the database is running.

- The first run downloads a MongoDB binary, so it can take a minute.
- **All data is deleted when you stop it with `Ctrl+C`.** You will need to sign in and connect Drive again after each restart.

### Option B: Install MongoDB on your machine (data is kept)

1. Download **MongoDB Community Server** from the [MongoDB download page](https://www.mongodb.com/try/download/community).
   - **Windows:** run the `.msi` installer, choose **Complete**, and leave **Install MongoDB as a Service** checked. It then starts automatically with Windows.
   - **macOS:** with [Homebrew](https://brew.sh/):
     ```bash
     brew tap mongodb/brew
     brew install mongodb-community
     brew services start mongodb-community
     ```
   - **Linux (Ubuntu):** follow the [official Ubuntu guide](https://www.mongodb.com/docs/manual/tutorial/install-mongodb-on-ubuntu/), then run `sudo systemctl start mongod`.
2. Optional: install [MongoDB Compass](https://www.mongodb.com/products/tools/compass), a visual tool for browsing your data. Connect it to `mongodb://127.0.0.1:27017`.
3. Your connection string is:
   ```dotenv
   MONGODB_URI=mongodb://127.0.0.1:27017/killobyte
   ```

### Option C: MongoDB Atlas (free cloud database)

1. Create a free account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) and create a free **M0** cluster.
2. Under **Database Access**, create a database user with a username and password.
3. Under **Network Access**, choose **Add IP Address → Add Current IP Address**.
4. Choose **Connect → Drivers** and copy the connection string. It looks like this:
   ```dotenv
   MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/killobyte
   ```
   Replace `<username>` and `<password>` with the user you created.

You do not need to create collections. The API creates its collections and indexes when it starts.

## Step 4: Set up Google Cloud

Killobyte uses Google for two things: **sign-in** (who you are) and **Google Drive** (your images). Both need an **OAuth client** from Google Cloud Console. At the end of this step you will have a file called `credential.json`.

### 4.1 Create a project

1. Open [Google Cloud Console](https://console.cloud.google.com/) and sign in.
2. Click the project picker at the top of the page, then **New Project**.
3. Name it, for example `killobyte-local`, and click **Create**. Make sure the new project is selected in the project picker.

### 4.2 Enable the Google Drive API

1. Open **APIs & Services → Library** (or go to the [API Library](https://console.cloud.google.com/apis/library)).
2. Search for **Google Drive API**, open it, and click **Enable**.

### 4.3 Configure the OAuth consent screen

The consent screen is the page Google shows when a user signs in and grants permissions.

1. Open **APIs & Services → OAuth consent screen** (in newer consoles this is **Google Auth Platform → Branding**). Click **Get started** if asked.
2. Fill in:
   - **App name:** `Killobyte (local)`
   - **User support email:** your email
   - **Audience / User type:** **External**
   - **Developer contact email:** your email
3. Save.
4. Open **Data Access** (or **Scopes**), click **Add or remove scopes**, and add these scopes:

   | Scope | Why the app needs it |
   | --- | --- |
   | `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile` | Sign-in: your name, email, and picture |
   | `https://www.googleapis.com/auth/drive.readonly` | Read your Drive images for the gallery |
   | `https://www.googleapis.com/auth/drive.file` | Upload the compressed copies to the `optimise` folder |

   If a scope is not in the list, paste it into **Manually add scopes**. Click **Update**, then **Save**.
5. Open **Audience** (or **Test users**) and click **Add users**. Add every Google account you will sign in with. **While the app is in "Testing" mode, only these accounts can sign in.**

### 4.4 Create the OAuth client and download `credential.json`

1. Open **APIs & Services → Credentials** (or **Google Auth Platform → Clients**).
2. Click **Create credentials → OAuth client ID**.
3. **Application type:** **Web application**. **Name:** `Killobyte local web`.
4. Under **Authorized JavaScript origins**, add:
   ```text
   http://localhost:3000
   ```
5. Under **Authorized redirect URIs**, add exactly:
   ```text
   http://localhost:3000/api/auth/google/callback
   ```
   This must match `GOOGLE_REDIRECT_URI` in `apps/api/.env` character for character. A missing `/` or `https` instead of `http` will cause a `redirect_uri_mismatch` error.
6. Click **Create**. In the dialog, click **Download JSON**.
7. Rename the downloaded file to `credential.json` and move it to `apps/api/credential.json`.

The file should look like this (with your own values):

```json
{
  "web": {
    "client_id": "1234567890-abc.apps.googleusercontent.com",
    "client_secret": "GOCSPX-...",
    "redirect_uris": ["http://localhost:3000/api/auth/google/callback"],
    "...": "other fields Google adds"
  }
}
```

The top-level key must be `"web"`. If it is `"installed"`, you created a **Desktop** client by mistake. Create a new **Web application** client instead.

> **Security:** `credential.json` contains a secret. It is listed in `.gitignore`, so Git will not commit it. Never share it, paste it in chat, or commit it.

Google can take a few minutes to apply changes to OAuth clients. If sign-in fails right after setup, wait five minutes and try again.

## Step 5: Create the environment files

Environment files (`.env`) hold settings and secrets that differ per machine. They are ignored by Git. Each app has a `.env.example` template to copy.

### 5.1 API settings: `apps/api/.env`

Copy the template:

```bash
# macOS, Linux, or Git Bash
cp apps/api/.env.example apps/api/.env
```

```powershell
# Windows PowerShell
Copy-Item apps/api/.env.example apps/api/.env
```

Now generate two random secrets. Run each command and copy the output.

**`SESSION_SECRET`** signs login sessions and cookies:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

**`DRIVE_TOKEN_KEY`** encrypts Drive refresh tokens before they are saved in MongoDB. It must be exactly **32 random bytes encoded as base64**, or the API refuses to start:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Open `apps/api/.env` and fill it in:

```dotenv
# Port the API listens on
PORT=5001

# Address of the web app. Requests from other origins are rejected.
WEB_ORIGIN=http://localhost:3000

# Must match the redirect URI you registered in Google Cloud (Step 4.4)
GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/google/callback

# Path to the OAuth client file, relative to apps/api
GOOGLE_CREDENTIALS_FILE=credential.json

# Paste the output of the SESSION_SECRET command
SESSION_SECRET=paste-your-session-secret-here

# Paste the output of the DRIVE_TOKEN_KEY command (ends with "=")
DRIVE_TOKEN_KEY=paste-your-32-byte-base64-key-here

# From Step 3. Use your Atlas string if you chose Option C.
MONGODB_URI=mongodb://127.0.0.1:27017/killobyte
MONGODB_DB_NAME=killobyte
```

| Variable | Required | What it is |
| --- | --- | --- |
| `PORT` | No (default `5001`) | API port. If you change it, change `DRIVE_BACKEND_URL` too. |
| `WEB_ORIGIN` | Yes | Web app address. Requests that change data must come from this origin, and sign-in redirects back to it. |
| `GOOGLE_REDIRECT_URI` | Yes | Where Google sends users after sign-in. |
| `GOOGLE_CREDENTIALS_FILE` | Yes | Path to `credential.json`. |
| `SESSION_SECRET` | Yes | Long random string. Keep it the same between restarts, or everyone is signed out. |
| `DRIVE_TOKEN_KEY` | Yes | 32-byte base64 key. **If you change it, saved Drive connections can no longer be decrypted** and users must reconnect Drive. |
| `MONGODB_URI` | Yes | MongoDB connection string. |
| `MONGODB_DB_NAME` | No (default `killobyte`) | Database name. |
| `WEB_PROXY_SHARED_SECRET` | Production only | See [Production notes](#production-notes). Leave it unset locally. |
| `NODE_ENV` | Local only | Set to `development` locally (the template already does). Without it the API cannot read the visitor IP, so visitor tracking, the free-upload limit and the beta sign-up answer `ClientIpUnavailable`. |
| `RESEND_API_KEY` | For the beta form | [Resend](https://resend.com) API key used to send the beta emails. Without it the beta form shows "verification email could not be sent". Production gets it from a GitHub secret. |
| `ADMIN_EMAIL` | For the beta form | Where the "new beta request" notice goes. Separate several addresses with commas. |
| `ADMIN_API_SECRET` | For the admin dashboard | Lets the dashboard give beta access. Use the same value in `admin/.env`, at least 32 characters. |

### 5.2 Web settings: `apps/web/.env.local`

Next.js reads `.env.local`, not `.env.example`. Copy the template:

```bash
# macOS, Linux, or Git Bash
cp apps/web/.env.example apps/web/.env.local
```

```powershell
# Windows PowerShell
Copy-Item apps/web/.env.example apps/web/.env.local
```

For local development it only needs one line:

```dotenv
DRIVE_BACKEND_URL=http://localhost:5001
```

Leave `TRUSTED_CLIENT_IP_HEADER` and `WEB_PROXY_SHARED_SECRET` commented out locally.

### Checklist before running

- [ ] `apps/api/credential.json` exists and starts with `{"web":`
- [ ] `apps/api/.env` exists, with `SESSION_SECRET` and `DRIVE_TOKEN_KEY` filled in
- [ ] `apps/web/.env.local` exists with `DRIVE_BACKEND_URL=http://localhost:5001`
- [ ] MongoDB is running (Step 3)

## Step 6: Run the app

Open **three terminals** in the project root. (If MongoDB is installed as a service or you use Atlas, you only need two.)

```bash
# Terminal 1 — database (only for Option A in Step 3)
npm run dev:mongo -w @killobyte/api
```

```bash
# Terminal 2 — API
npm run dev:api
```

Wait until you see `API listening on http://localhost:5001`.

```bash
# Terminal 3 — web app
npm run dev:web
```

Wait until Next.js prints `Ready`.

### Check that everything works

1. Open <http://localhost:5001/api/health>. You should see `{"status":"ok"}`. This proves the **API** is running.
2. Open <http://localhost:3000/api/drive/health>. You should see the same response. This proves the **web app can reach the API**.
3. Open <http://localhost:3000>. You should see the landing page.
4. Click **Get started** (or open <http://localhost:3000/connect>) and choose **Continue with Google**. Sign in with an account you added as a test user.
5. Google may warn **"Google hasn't verified this app"**. That is normal for a testing app. Click **Continue**.
6. Grant the Drive permissions when asked. You will land on the dashboard.
7. Open the **Gallery**, select a few images, and click **Compress**. When the job finishes, open Google Drive and look for the `optimise` folder.

Both dev servers reload automatically when you save a file.

## Troubleshooting

| Problem | Likely cause and fix |
| --- | --- |
| API exits with `MONGODB_URI must be set` | `apps/api/.env` is missing or not in `apps/api/`. Check Step 5.1. |
| API exits with `connect ECONNREFUSED 127.0.0.1:27017` | MongoDB is not running. Start it (Step 3). |
| API exits with `DRIVE_TOKEN_KEY must be 32 random bytes encoded as base64` | The key is empty or wrong. Generate it again with the command in Step 5.1. |
| API exits with `ENOENT ... credential.json` | `credential.json` is not in `apps/api/`, or the file name is different. |
| `Google Web OAuth credentials are missing` | You downloaded a Desktop client. Create a **Web application** client (Step 4.4). |
| Google shows `Error 400: redirect_uri_mismatch` | The redirect URI in Google Cloud does not exactly match `GOOGLE_REDIRECT_URI`. |
| Google shows `Error 403: access_denied` | Your account is not a test user. Add it in Step 4.3, point 5. |
| `http://localhost:3000/api/drive/health` fails but `:5001/api/health` works | `apps/web/.env.local` is missing or `DRIVE_BACKEND_URL` is wrong. Restart `npm run dev:web` after changing it. |
| Gallery says Drive is not connected | Click **Connect Drive** on the dashboard and tick every permission box on Google's screen. |
| `EADDRINUSE: address already in use :::5001` | Another program uses the port. Stop it, or change `PORT` and `DRIVE_BACKEND_URL` together. |
| Signed out after restarting | Expected with Option A in Step 3, because the database is deleted. Use Option B or C to keep data. |
| `sharp` fails to install | Delete `node_modules` and run `npm install` again with Node.js 24. |

## Useful commands

Run these from the project root.

| Command | What it does |
| --- | --- |
| `npm install` | Installs packages for both apps. |
| `npm run dev:web` | Starts the web app on port 3000. |
| `npm run dev:api` | Starts the API on port 5001 and restarts it on changes. |
| `npm run dev:mongo -w @killobyte/api` | Starts a temporary MongoDB. |
| `npm run lint` | Checks the web app code for problems. |
| `npm run typecheck -w @killobyte/api` | Checks the API's TypeScript types. |
| `npm run build` | Builds the web app for production. |
| `npm run build:api` | Compiles the API into `apps/api/dist/`. |
| `npm run start:api` | Runs the compiled API. Run `build:api` first. |
| `npm run test:auth -w @killobyte/api` | Runs the API's sign-in token tests. See `apps/api/package.json` for every test script. |

**Before you open a pull request**, run `npm run lint`, `npm run typecheck -w @killobyte/api`, `npm run build`, and `npm run build:api`. All must pass.

## Contribution rules: branches, commits, and pull requests

These rules keep the history easy to read and review. Pull requests that do not follow them will be asked to change before they are merged. Also read [AGENTS.md](AGENTS.md) for the coding rules (design system, comments, file size, and folder layout).

### 1. Branch names

Create a new branch from the latest `main` for every piece of work. Never commit directly to `main`.

```bash
git checkout main
git pull origin main
git checkout -b feature/gallery-size-filter
```

Use the format **`type/short-description`**, all lowercase, words separated by hyphens:

| Prefix | Use it for | Example |
| --- | --- | --- |
| `feature/` | A new feature | `feature/bulk-delete-originals` |
| `fix/` | A bug fix | `fix/gallery-empty-state-flicker` |
| `refactor/` | Restructuring code without changing behavior | `refactor/split-drive-gallery` |
| `docs/` | Documentation only | `docs/local-setup-guide` |
| `chore/` | Tooling, dependencies, config | `chore/upgrade-next-16-5` |
| `test/` | Adding or fixing tests | `test/compression-worker-retry` |
| `hotfix/` | An urgent production fix | `hotfix/session-cookie-expiry` |

Bad names: `my-branch`, `test123`, `Arnab_changes`, `fix`.

### 2. Commit messages

Use the [Conventional Commits](https://www.conventionalcommits.org/) format:

```text
type(scope): short summary in the present tense

Optional body: explain WHAT changed and WHY, not how.
Wrap lines at about 72 characters.
```

- **type:** `feat`, `fix`, `refactor`, `docs`, `chore`, `test`, `style`, or `perf`
- **scope (optional):** the area changed, such as `web`, `api`, `gallery`, `auth`, `compression`
- **summary:** under 72 characters, lowercase start, no full stop at the end, written as a command ("add", not "added")

Good examples:

```text
feat(gallery): add filter to show only images over 5 MB
fix(auth): redirect to dashboard when Drive consent is skipped
docs: add beginner setup guide for MongoDB and Google Cloud
refactor(api): move Drive token refresh into drive-credential service
```

Bad examples: `update`, `fixed stuff`, `changes`, `WIP`, `final final`.

### 3. A pull request has at most two commits

Every pull request may contain **a maximum of two commits**. This keeps each change focused and easy to review and revert. A common split is:

1. The main change, for example `feat(gallery): add size filter`
2. An optional follow-up, for example `test(gallery): cover size filter edge cases` or `docs: describe size filter`

If you made more commits while working, **squash** them into one or two before you open the pull request:

```bash
# Combine all your commits into one, keeping the changes
git fetch origin
git reset --soft origin/main
git commit -m "feat(gallery): add filter to show only images over 5 MB"

# Update the remote branch (only on your own feature branch, never on main)
git push --force-with-lease
```

If review feedback needs changes, amend your existing commit instead of adding new ones:

```bash
git add .
git commit --amend --no-edit
git push --force-with-lease
```

If your work cannot fit in two commits, it is too large for one pull request. Split it into smaller pull requests.

### 4. Pull request description

The pull request title follows the same format as a commit message, for example `feat(gallery): add filter to show only images over 5 MB`.

The description must explain the **whole feature** so a reviewer understands it without reading every line of code. Use this template:

```markdown
## What
A short summary of what this pull request does.

## Why
The problem it solves or the reason for the change. Link the issue if there is one (Closes #12).

## How
How the change works: main files changed, new API routes, database changes,
new environment variables, and any decisions a reviewer should know about.

## How to test
1. Step-by-step instructions a reviewer can follow locally.
2. What they should see.

## Screenshots
Before and after images for any UI change.

## Checklist
- [ ] Branch name follows `type/short-description`
- [ ] At most two commits, each with a Conventional Commit message
- [ ] `npm run lint`, `npm run typecheck -w @killobyte/api`, `npm run build`, and `npm run build:api` pass
- [ ] New environment variables are added to the matching `.env.example`
- [ ] No secrets, `.env` files, or `credential.json` are committed
- [ ] README or docs updated if setup or behavior changed
```

### 5. Before you push: quick checklist

- `git status` shows only files that belong to your change.
- You did not commit `.env`, `.env.local`, `credential.json`, or `node_modules/`.
- Your branch is up to date with `main` (`git pull --rebase origin main`).
- All checks in [Useful commands](#useful-commands) pass.

## Production notes

You do not need this section to run the project locally.

### Free local-upload limit and visitor counts

Anonymous visitors and signed-in free accounts share 10 successful local-upload compressions per IP address. Google Drive compression does not use this allowance, and failed uploads do not use a slot. New accounts have `plan: "free"`; a `users` record with `plan: "premium"` bypasses the limit. Checkout and automatic plan activation are not implemented yet.

MongoDB stores one `freeCompressionUsage` document per IP and one `visitorIps` document per distinct visitor IP. These records do not expire automatically.

### Beta sign-up emails

The beta form on `/beta` verifies every address before accepting a request:

1. The visitor submits the form, and the API emails a 6-digit one-time code (valid 10 minutes, 5 attempts, one resend a minute, 5 codes an hour per address, 10 addresses an hour per IP).
2. After the right code is entered, the visitor receives the confirmation from `email-template/beta-confirmation.*`, and `ADMIN_EMAIL` receives a notice with the name, email, GitHub username and contributor choice.
3. A wrong, expired or never-entered code sends neither of those two emails. The submission is still kept, marked `pending`.
4. An admin opens **Beta requests** in the [admin dashboard](admin/README.md) and clicks **Give access**. The API then emails `email-template/beta-access-user.*`, or `beta-access-contributor.*` for people who offered to contribute, and stores `accessGrantedAt`. The click does not change Google: while the OAuth app is in "Testing" mode, add the person under **Test users** first, or Google will refuse their sign-in.

All emails are sent through Resend from `no-reply@killobyte.in`, so **the `killobyte.in` domain must be verified in your Resend account** (DNS records) before real addresses receive anything. Every submission is stored permanently in one MongoDB collection, `betaUsers`, with one record per email address. Nothing expires or is deleted automatically, and unverified submissions are kept too, so filter on `status: "verified"` for the real beta users. Each record holds `_id` (the user id), `fullName`, `email`, `githubUsername`, `wantsToContribute`, `status` (`pending` or `verified`), `ip`, `requestedAt`, `verifiedAt` (`null` until verified), and `confirmationSentAt` / `adminNotifiedAt` (when each email was delivered, `null` if not). It also keeps the working data for the code (a hash of it, expiry, attempts and resend counters). The code itself is never stored, and its hash is cleared once the user is verified. Note that `ip` is the visitor's IP address as plain text.

In production, add `RESEND_API_KEY` and `ADMIN_EMAIL` to `/etc/killobyte/api.env` on the Ubuntu server, like the other API settings. The container reads that file when it starts, so the new values apply from the next deploy (or after recreating the container). The deploy pipeline does not take them from GitHub secrets.

### Trusted client IPs

In production, set `TRUSTED_CLIENT_IP_HEADER` for the web app to a header your ingress sets to the real client address (on Vercel, `x-forwarded-for`). Without it, visitor and local-quota requests are refused.

Set `WEB_PROXY_SHARED_SECRET` to the same random value in the Next.js environment and the Express environment (`/etc/killobyte/api.env` on the Ubuntu server). Generate it with `openssl rand -hex 32`, and use HTTPS in `DRIVE_BACKEND_URL` when the API runs on a separate server. Deploy the web app with the secret before enabling it on the API.

### Deployment

Backend deployment to Ubuntu, GitHub Actions secrets, and release activation are described in [apps/api/README.md](apps/api/README.md).
