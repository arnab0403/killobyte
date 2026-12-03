# Killobyte API

## Local setup

1. Run `npm install` from the repository root.
2. Copy `.env.example` to `apps/api/.env` and set `MONGODB_URI`, `SESSION_SECRET`, and the Google OAuth credential file path. Keep credentials out of Git.
3. Set `DRIVE_BACKEND_URL=http://localhost:5001` in `apps/web/.env.local`.
4. Run `npm run dev:api` and `npm run dev:web` from the repository root.

The Google Web OAuth redirect URI must be `http://localhost:3000/api/auth/google/callback` for the default local setup. The API connects to MongoDB and creates its indexes before it starts listening. A stable `SESSION_SECRET` keeps encrypted MongoDB sessions and signed login tokens usable across restarts.

## User journey

Google sign-in creates or updates the `users` record with the verified account ID, name, email, and avatar. Only after that write succeeds, the API sets an HTTP-only JWT cookie bound to the stored session. Private requests validate both cookies and reload the user's profile from MongoDB, so a refresh shows current account data. Drive credentials stay in the server session. The dashboard then asks for Drive permission. The gallery sends only selected image IDs to the API. The API saves smaller JPEG copies in its managed `optimise` folder and leaves original files unchanged.

The `imagesOptimized` total counts unique original image IDs that received a saved copy. `totalBytesSaved` adds each original size minus its current optimized-copy size. These figures describe optimized copies; they do not claim that Drive quota was freed. Anonymous local uploads do not affect account totals.

## Checks

- `npm run typecheck --workspace @killobyte/api`
- `npm run build --workspace @killobyte/api`
- `npm run test:integration --workspace @killobyte/api` uses a disposable local MongoDB database by default. Set `TEST_MONGODB_URI` only for an explicitly disposable test MongoDB server.
- `npm run test:auth --workspace @killobyte/api` checks JWT integrity, expiry, and payload contents.
- `npm run test:auth:integration --workspace @killobyte/api` checks login cookies, fresh MongoDB profile reads, invalid tokens, and logout in a disposable database.
- `npm run lint --workspace @killobyte/web`
- `npm run build --workspace @killobyte/web`

With both services running, `test:smoke` checks a seeded signed-in session through the web proxy. Run it only with `MONGODB_DB_NAME` set to an isolated name beginning with `killobyte_smoke_`. It creates and removes its own test account and result records.
