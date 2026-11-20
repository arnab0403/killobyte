# Killobyte Frontend

Next.js frontend for the Google Drive image optimizer.

## Getting Started

Start the Express backend from `D:\practice\google-drive-size-optimise`:

```powershell
npm start
```

Copy `.env.example` to `.env.local` if the backend is not running at its
default `http://localhost:5000` origin. Then start the frontend:

```powershell
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The frontend uses
same-origin route handlers under `/api/drive/*` to communicate with Express.

## Connected flow

- `/connect` checks backend token status and starts Google OAuth.
- `/api/drive/connect` redirects to the Express `/connect` endpoint.
- `/api/drive/status` reads JSON status from the Express `/` endpoint.
- `/drive-job` calls `/api/drive/images` and displays processing results.
- Express handles `/oauth2callback` and returns the browser to the requested
  frontend page after successful authorization.
