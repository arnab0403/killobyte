# Task: Keep Google Drive access alive past 1 hour using refresh tokens

You are working in the Killobyte monorepo at `f:\Work\killobyte-frontend`.
- Backend: `apps/api` (Express 5, TypeScript, CommonJS with `import x = require("...")` syntax, MongoDB, `googleapis`).
- Frontend: `apps/web` (Next.js).

Read `AGENTS.md` at the repo root first and follow every rule in it. The most important rules for this task:
- Add a short comment **directly above every function, handler, callback and helper** you create or change. The comment says *why the function exists*, not just its name.
- Backend modules keep HTTP handling in `*.controller.ts`, business rules in `*.service.ts`, and database or Google access in `*.repository.ts`.
- Frontend requests to APIs live in `apps/web/lib/api/`.
- Do **not** edit `apps/web/app/globals.css`.
- Do **not** stage or commit anything. Leave all changes uncommitted.
- Follow the existing code style exactly: the `import x = require("...")` imports, `export = { ... }` exports, two-space indentation, double quotes and semicolons.

Work through the steps **in order**. After each step, run the checks listed under "Verification" and fix every error before moving on.

---

## 1. Background: why this is needed

Today, when a user connects Google Drive, the backend stores only Google's **access token** in the browser's Express session (`request.session.driveAccess`). That token expires after 1 hour. The background compression worker (`apps/api/src/modules/image-compression/image-compression.worker.ts`) reads that session before every image, and once `expiresAt <= Date.now()` it stops the job with "Reconnect Google Drive". Large batches therefore die after about 1 hour.

**The fix:**
1. When the user connects Drive, ask Google for **offline access**. Google then also returns a **refresh token**.
2. Store the refresh token **per user** (not per browser session), **encrypted**, in a new MongoDB collection `driveCredentials`.
3. Build every Drive client from the refresh token plus our OAuth client ID and secret. The `googleapis` library then gets new access tokens automatically, forever, until the user revokes access.
4. The worker looks up the refresh token by `job.userId`, so jobs keep running when the browser is closed, the session expires, or the user logs out.
5. If Google says the refresh token is no longer valid (`invalid_grant`, or HTTP 401), delete the stored credential and show the existing "Reconnect Google Drive" flow.

**Decisions already made (do not change them):**
- Keep the current scopes (`drive.readonly` + `drive.file`). Do **not** implement Google Picker.
- Logging out does **not** delete the Drive credential, so running jobs finish.
- Add a "disconnect Drive" backend endpoint plus a frontend API function. Do **not** add any UI button for it.
- Out of scope: proxying thumbnails, streaming downloads, and changing the 8-hour login session.

---

## 2. Files you will touch

Create:
- `apps/api/src/modules/shared/google-oauth-config.ts`
- `apps/api/src/modules/drive-credential/drive-credential.types.ts`
- `apps/api/src/modules/drive-credential/drive-credential.encryption.ts`
- `apps/api/src/modules/drive-credential/drive-credential.repository.ts`
- `apps/api/src/modules/drive-credential/drive-credential.service.ts`
- `apps/api/test/drive-credential.test.ts`

Modify:
- `apps/api/.env.example`
- `apps/api/package.json` (one new test script)
- `apps/api/src/server.ts`
- `apps/api/src/modules/auth/auth.repository.ts`
- `apps/api/src/modules/auth/auth.service.ts`
- `apps/api/src/modules/auth/auth.controller.ts`
- `apps/api/src/modules/auth/auth.routes.ts`
- `apps/api/src/modules/auth/auth.types.ts`
- `apps/api/src/modules/shared/drive-client.ts`
- `apps/api/src/modules/shared/drive-request.ts`
- `apps/api/src/modules/image/image.controller.ts`
- `apps/api/src/modules/image/image.service.ts`
- `apps/api/src/modules/image/image.repository.ts`
- `apps/api/src/modules/image-compression/image-compression.controller.ts`
- `apps/api/src/modules/image-compression/image-compression.service.ts`
- `apps/api/src/modules/image-compression/image-compression.repository.ts`
- `apps/api/src/modules/image-compression/image-compression.worker.ts`
- `apps/api/src/modules/me/me.controller.ts`
- `apps/api/src/modules/me/me.service.ts`
- `apps/api/test/optimization.integration.test.ts`
- `apps/web/app/api/auth/[...path]/route.ts`
- `apps/web/lib/api/auth.ts`

---

## Step 1: Encryption key and the credential module

### 1a. Environment variable
In `apps/api/.env.example`, add this line after `SESSION_SECRET=...`:
```
# 32 random bytes, base64. Generate with: node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
DRIVE_TOKEN_KEY=
```
Do **not** edit `apps/api/.env` (it holds real secrets). In your final message, tell the user to add `DRIVE_TOKEN_KEY` to `apps/api/.env` themselves.

### 1b. `drive-credential.types.ts`
```ts
// One user's long-lived Drive permission, stored encrypted so a database leak does not expose Drive.
export type DriveCredentialRecord = {
  _id: string; // the Google user ID (same as users._id)
  encryptedRefreshToken: string;
  canUpload: boolean; // true when the user granted the drive.file scope
  scopes: string[];
  connectedAt: Date;
  updatedAt: Date;
};

// What the rest of the app needs to talk to Drive for a user.
export type DriveConnection = {
  refreshToken: string;
  canUpload: boolean;
};
```

### 1c. `drive-credential.encryption.ts`
Implement AES-256-GCM with Node's `crypto` module:
- `readEncryptionKey()`: reads `process.env.DRIVE_TOKEN_KEY` and decodes it with `Buffer.from(value, "base64")`. Throw `new Error("DRIVE_TOKEN_KEY must be 32 random bytes encoded as base64.")` if the variable is missing or the decoded length is not exactly 32.
- `encryptToken(plainText: string): string`: 12-byte random IV, `crypto.createCipheriv("aes-256-gcm", key, iv)`. Return the string `v1.<iv>.<authTag>.<cipherText>`, with each part encoded as `base64url`.
- `decryptToken(encrypted: string): string`: split on `.`, require exactly 4 parts with the first part `"v1"`, call `setAuthTag`, and decrypt. Any failure throws (callers handle it).
- `assertEncryptionKeyConfigured()`: calls `readEncryptionKey()` so startup fails early with a clear message.
- Export: `export = { encryptToken, decryptToken, assertEncryptionKeyConfigured };`

### 1d. `drive-credential.repository.ts`
Follow `apps/api/src/modules/user/user.repository.ts` as the pattern.
- `credentials()` returns `databaseService.getDatabase().collection<DriveCredentialRecord>("driveCredentials")`.
- `saveCredential(userId, encryptedRefreshToken, canUpload, scopes)`: `updateOne({ _id: userId }, { $set: { encryptedRefreshToken, canUpload, scopes, updatedAt: now }, $setOnInsert: { connectedAt: now } }, { upsert: true })`.
- `findCredential(userId)`: `findOne({ _id: userId })`.
- `deleteCredential(userId)`: `deleteOne({ _id: userId })`.

No extra index is needed because `_id` is the user ID.

### 1e. `drive-credential.service.ts`
- `storeRefreshToken(userId: string, refreshToken: string, scopes: string[], canUpload: boolean)`: encrypt the token, then save it.
- `readDriveConnection(userId: string): Promise<DriveConnection | null>`: find the record and return `null` if there is none. Decrypt inside `try/catch`: if decryption fails (for example, the key changed), log `console.error("A stored Drive credential could not be decrypted.")` without the token, delete the record, and return `null`. Otherwise return `{ refreshToken, canUpload }`.
- `forgetDriveConnection(userId: string)`: deletes the record. It should not throw if nothing exists.
- Export all three functions.

**Never log a refresh token, an access token, or a full Google error object** (it can contain tokens). Log only `error.message`, as the existing code does.

### Verification
`cd apps/api && npm run typecheck`

---

## Step 2: Shared OAuth config and a self-refreshing Drive client

### 2a. `shared/google-oauth-config.ts`
Move the credential-file reading out of `auth/auth.repository.ts` into here, and make it **synchronous and cached**:
```ts
import fs = require("node:fs");
import process = require("node:process");

type GoogleCredentialFile = { web?: { client_id?: string; client_secret?: string } };
type GoogleOAuthConfig = { clientId: string; clientSecret: string };

let cachedConfig: GoogleOAuthConfig | null = null;

// Reads the server-only Web OAuth client once, because every Drive client and sign-in needs it.
function readGoogleOAuthConfig(): GoogleOAuthConfig {
  if (cachedConfig) return cachedConfig;
  const credentialsPath = process.env.GOOGLE_CREDENTIALS_FILE || "credential.json";
  const credentials = JSON.parse(fs.readFileSync(credentialsPath, "utf8")) as GoogleCredentialFile | null;
  const { client_id: clientId, client_secret: clientSecret } = credentials?.web ?? {};
  if (!clientId || typeof clientId !== "string" || !clientSecret || typeof clientSecret !== "string") {
    throw new Error("Google Web OAuth credentials are missing.");
  }
  cachedConfig = { clientId, clientSecret };
  return cachedConfig;
}

export = { readGoogleOAuthConfig };
```
Then in `auth/auth.repository.ts`, change `createGoogleClient` to use `readGoogleOAuthConfig()` instead of reading the file itself. Remove the now-unused `fs`, `process` and `GoogleCredentialFile` there. Keep `createGoogleClient` returning `{ client, clientId }`.

### 2b. Rewrite `shared/drive-client.ts`
The Drive client must now be built from a **refresh token**. Creating a new OAuth2 client for every call would hit Google's token endpoint on every request, so **cache one OAuth2 client per refresh token**:
```ts
import crypto = require("node:crypto");
import googleapis = require("googleapis");
import googleOAuthConfig = require("./google-oauth-config");

type OAuth2Client = InstanceType<typeof googleapis.google.auth.OAuth2>;

const maxCachedClients = 200;
// Keyed by a hash of the refresh token so the raw token is never used as a map key in memory dumps or logs.
const authClients = new Map<string, OAuth2Client>();

// Hashes a refresh token into a cache key.
function cacheKey(refreshToken: string) {
  return crypto.createHash("sha256").update(refreshToken).digest("hex");
}

// Returns one long-lived OAuth2 client per user, which renews its own 1-hour access token when needed.
function readAuthClient(refreshToken: string) {
  const key = cacheKey(refreshToken);
  const existing = authClients.get(key);
  if (existing) return existing;

  const { clientId, clientSecret } = googleOAuthConfig.readGoogleOAuthConfig();
  const authClient = new googleapis.google.auth.OAuth2(clientId, clientSecret);
  authClient.setCredentials({ refresh_token: refreshToken });

  if (authClients.size >= maxCachedClients) {
    const oldestKey = authClients.keys().next().value;
    if (oldestKey) authClients.delete(oldestKey);
  }
  authClients.set(key, authClient);
  return authClient;
}

// Creates a Drive client that acts for the user and keeps working past the 1-hour access-token limit.
function createDriveClient(refreshToken: string) {
  return googleapis.google.drive({ version: "v3", auth: readAuthClient(refreshToken) });
}

// Drops a cached client after its refresh token is revoked or disconnected.
function forgetDriveClient(refreshToken: string) {
  authClients.delete(cacheKey(refreshToken));
}

// Tells Google to invalidate the refresh token when the user disconnects Drive.
async function revokeRefreshToken(refreshToken: string) {
  await readAuthClient(refreshToken).revokeToken(refreshToken);
  forgetDriveClient(refreshToken);
}

export = { createDriveClient, forgetDriveClient, revokeRefreshToken };
```
If TypeScript complains about the `OAuth2Client` type, import it with `import type { OAuth2Client } from "google-auth-library";` instead (it ships with `googleapis`). Check that it resolves; don't add a new dependency.

### 2c. Rename `accessToken` to `refreshToken` in the Drive repositories and services
The signatures keep the **same parameter position**; only the name and meaning change (the existing tests mock `compressImage(_token, imageId)` and must keep working):
- `image/image.repository.ts`: `fetchImagePage(refreshToken, pageSize, pageToken)`.
- `image/image.service.ts`: `listImagePage(userId, refreshToken, pageToken)`.
- `image-compression/image-compression.repository.ts`: `fetchFileDetails`, `downloadFile`, `findOrCreateOutputFolder` and `saveCompressedImage` take `refreshToken` as their first parameter.
- `image-compression/image-compression.service.ts`: `compressImage(refreshToken, ...)` and `compressImages(refreshToken, ...)`.

Every one of them already calls `driveClient.createDriveClient(...)`. Just pass the refresh token through. Update the comments if they mention access tokens.

### Verification
`npm run typecheck`. It will fail in the controllers and the worker; those are fixed in Steps 4–5. Fix only errors inside the files you changed in this step.

---

## Step 3: Detect a revoked Drive permission

In `shared/drive-request.ts`, add and export:
```ts
// True when Google refuses the user's Drive permission itself (revoked, expired refresh token, password reset),
// as opposed to a temporary or per-file error. Every such error requires the user to reconnect Drive.
function isDriveAuthorizationError(error: unknown) {
  if (readErrorStatus(error) === 401) return true;
  if (typeof error !== "object" || error === null) return false;
  const response = "response" in error ? (error as { response?: { data?: { error?: unknown } } }).response : undefined;
  if (response?.data?.error === "invalid_grant") return true;
  return error instanceof Error && error.message.includes("invalid_grant");
}
```
Then replace **every** `readErrorStatus(error) === 401` check in the backend with `isDriveAuthorizationError(error)`. There are exactly four places:
1. `shared/drive-request.ts` inside `sendDriveError`
2. `image-compression/image-compression.service.ts` inside the `catch` of `compressImage` (it re-throws so the whole job stops)
3. `image-compression/image-compression.worker.ts` inside the `catch` of `processClaimedJob`
4. `image-compression/image-compression.controller.ts` inside the `catch` of `compressImages`

Search with `grep -rn "=== 401" apps/api/src` afterwards. Nothing should remain.

---

## Step 4: Sign-in flow stores the refresh token

### 4a. `auth/auth.repository.ts`
Add an `offlineAccess: boolean` field to `GoogleAuthorizationOptions`. In `createGoogleAuthorization`:
```ts
const url = new URL(client.generateAuthUrl({
  scope: scopes,
  state,
  // Drive connection needs a refresh token so background jobs can run longer than an hour.
  // "consent" makes Google return a refresh token even if the user granted access before.
  ...(offlineAccess
    ? { access_type: "offline", prompt: "consent select_account", include_granted_scopes: true }
    : { prompt: "select_account" }),
}));
```
Keep the nonce and PKCE lines unchanged.

### 4b. `auth/auth.service.ts`
- In `beginGoogleSignIn`, pass `offlineAccess: includeDriveAccess` to `createGoogleAuthorization`.
- Replace `readDriveAccess(tokens)` with `readDriveGrant(tokens)`. It returns `{ refreshToken: string; canUpload: boolean; scopes: string[] } | null`, and returns `null` unless the granted scopes include `driveReadScope` **and** `tokens.refresh_token` is a non-empty string. Its `tokens` parameter type needs `refresh_token?: string | null | undefined` added.
- In `completeGoogleSignIn`, after the profile is saved:
  ```ts
  const driveGrant = readDriveGrant(tokens);
  if (driveGrant) {
    await driveCredentialService.storeRefreshToken(user.id, driveGrant.refreshToken, driveGrant.scopes, driveGrant.canUpload);
  }
  return { user, driveConnected: Boolean(driveGrant) };
  ```
  **Important:** an identity-only sign-in (no Drive scopes) must **not** delete or overwrite an existing credential. Only write when there is a grant.
- If the attempt asked for Drive (`attempt.expectedUserId` is set) but `driveGrant` is `null`, throw `new Error("DriveGrantMissing")`. The controller already sends errors on Drive attempts to `/dashboard?drive=failed`.
- Replace `describeDriveAccess(driveAccess)` with:
  ```ts
  // Describes the user's stored Drive permission without exposing any token to the browser.
  function describeDriveConnection(connection: DriveConnection | null) {
    if (!connection) return { connected: false, status: "not-connected" as const };
    if (!connection.canUpload) return { connected: false, status: "limited" as const };
    return { connected: true, status: "connected" as const };
  }
  ```
  The `"expired"` status is no longer produced. Leave the frontend types that mention `"expired"` unchanged.
- Add:
  ```ts
  // Revokes Drive permission at Google and forgets it here, for an explicit "disconnect Drive" action.
  async function disconnectDrive(userId: string) {
    const connection = await driveCredentialService.readDriveConnection(userId);
    if (!connection) return;
    try {
      await driveClient.revokeRefreshToken(connection.refreshToken);
    } catch (error) {
      // The token may already be invalid at Google. Deleting our copy is what matters.
      console.warn("Google did not confirm the Drive revocation:", error instanceof Error ? error.message : "Unknown error");
    }
    await driveCredentialService.forgetDriveConnection(userId);
  }
  ```
- Update the exports: `beginGoogleSignIn, matchesSignInAttempt, completeGoogleSignIn, describeDriveConnection, disconnectDrive`.

### 4c. `auth/auth.types.ts`
Delete the `DriveAccess` type. Re-export or import `DriveConnection` from `../drive-credential/drive-credential.types` where needed.

### 4d. `auth/auth.controller.ts`
- Remove `driveAccess?: DriveAccess;` from the `SessionData` declaration and remove the `DriveAccess` import. Old sessions in MongoDB that still contain `driveAccess` are harmless and simply ignored.
- In `finishGoogleSignIn`: destructure `{ user, driveConnected }`, delete the `request.session.driveAccess = ...` line, and change the final redirect to `response.redirect(driveConnected ? driveDestination : dashboardUrl);`.
- `getSession` becomes `async`. If there is a `user`, read `await driveCredentialService.readDriveConnection(user.id)`, otherwise `null`, and respond with `drive: authService.describeDriveConnection(connection)`. Wrap the read in `try/catch`; on failure respond `503` with `{ error: "AccountUnavailable", message: "Your account could not be loaded." }`.
- `signOut`: leave it as it is. **Do not** delete the Drive credential on logout.
- Add a handler:
  ```ts
  // Lets the signed-in user remove Killobyte's Drive permission, so no background job can use it again.
  async function disconnectDrive(request: Request, response: Response) {
    if (request.get("origin") !== webOrigin) { response.sendStatus(403); return; }
    if (!request.authUser) { response.status(401).json({ error: "NotSignedIn", message: "Sign in to continue." }); return; }
    try {
      await authService.disconnectDrive(request.authUser.id);
      response.sendStatus(204);
    } catch {
      response.status(503).json({ error: "DriveDisconnectFailed", message: "Google Drive could not be disconnected. Try again." });
    }
  }
  ```
  Return it from `createAuthController`.

### 4e. `auth/auth.routes.ts`
Add `router.post("/drive/disconnect", authController.disconnectDrive);`.

### Verification
`npm run typecheck`. Fix the auth module errors now.

---

## Step 5: HTTP routes read the stored credential

### 5a. `shared/drive-request.ts`
Replace `requireDriveAccess` with an **async** function:
```ts
// Returns the signed-in user's stored Drive permission, or answers the request explaining why there is none.
async function requireDriveConnection(request: Pick<Request, "headers" | "authUser">, response: Response) {
  if (!request.authUser) {
    // keep the existing console.warn block about the missing session cookie, then:
    response.status(401).json({ error: "NotSignedIn", message: "Sign in to continue." });
    return null;
  }
  try {
    const connection = await driveCredentialService.readDriveConnection(request.authUser.id);
    if (!connection) {
      console.warn("Drive request refused: signed in, but Drive is not connected.");
      sendDriveNotConnected(response);
      return null;
    }
    return connection;
  } catch {
    response.status(503).json({ error: "AccountUnavailable", message: "Your account could not be loaded." });
    return null;
  }
}
```
Change `sendDriveError` to be `async`. When `isDriveAuthorizationError(error)` is true and `request.authUser` exists, `await driveCredentialService.forgetDriveConnection(request.authUser.id)` (inside a `try/catch` that ignores failures), then `sendDriveNotConnected(response)`. Remove the old `delete request.session.driveAccess` line.

Export: `requireDriveConnection, readErrorStatus, isDriveAuthorizationError, sendDriveError`.

### 5b. `image/image.controller.ts`
```ts
const driveConnection = await driveRequest.requireDriveConnection(request, response);
if (!driveConnection || !request.authUser) return;
...
const page = await imageService.listImagePage(request.authUser.id, driveConnection.refreshToken, ...);
...
} catch (error) {
  await driveRequest.sendDriveError(request, response, error);
}
```

### 5c. `image-compression/image-compression.controller.ts`
In both `compressImages` and `startJob`:
- `const driveConnection = await driveRequest.requireDriveConnection(request, response);`
- `driveAccess.canUpload` becomes `driveConnection.canUpload`.
- `driveAccess.accessToken` becomes `driveConnection.refreshToken`.
- `await` the `sendDriveError` call.
- Keep `queueRepository.enqueueJob(userId, request.sessionID, images)` unchanged. The worker no longer reads that session ID, but keeping it avoids a data migration.

### 5d. `me/me.service.ts` and `me/me.controller.ts`
- `readAccount(userId)` no longer takes `driveAccess`. Inside, add `driveCredentialService.readDriveConnection(userId)` to the existing `Promise.all`, and use `authService.describeDriveConnection(connection)`.
- In the controller, call `meService.readAccount(userId)`.

### Verification
`npm run typecheck`. Only worker, server and test errors should remain.

---

## Step 6: The worker uses the stored credential (the core fix)

In `image-compression/image-compression.worker.ts`:
- Remove the `util`, `Store` and `DriveAccess` imports. Import `driveCredentialService` and the `DriveConnection` type.
- `type ReadDriveConnection = (userId: string) => Promise<DriveConnection | null>;`
- In `processClaimedJob(job, readDriveConnection)`, inside the loop replace the access check with:
  ```ts
  // Re-reads before each image so a disconnect or revocation stops the job promptly.
  const connection = await readDriveConnection(job.userId);
  if (!connection?.canUpload) {
    await queueRepository.closeJob(job, succeeded, failed, reconnectError);
    return;
  }
  const { refreshToken } = connection;
  ```
  Then use `refreshToken` everywhere `accessToken` was used (`findOrCreateOutputFolder`, `compressImage`). **There must be no `expiresAt` check anymore.** That check is what killed jobs after 1 hour.
- In the `catch`:
  ```ts
  if (!driveRequest.isDriveAuthorizationError(error)) throw error;
  // Google no longer accepts this permission, so forget it and ask the user to reconnect.
  await driveCredentialService.forgetDriveConnection(job.userId);
  await queueRepository.closeJob(job, succeeded, failed, reconnectError);
  ```
- `runNextJob(readDriveConnection: ReadDriveConnection)`.
- `startCompressionWorker()` takes **no parameters**. Delete the inner `readSession`/`readDriveAccess` and pass `driveCredentialService.readDriveConnection` to `runNextJob`. Update its comment.
- Update the `reconnectError` usage comments if they mention sessions.

In `src/server.ts`:
- Right after `await optimizationRepository.ensureIndexes();`, call `driveCredentialEncryption.assertEncryptionKeyConfigured();` so a missing key fails at startup.
- Change `compressionWorker.startCompressionWorker(sessionStore);` to `compressionWorker.startCompressionWorker();`. `sessionStore` is still used by the session middleware, so keep it.

### Verification
`npm run typecheck`. Only test errors should remain.

---

## Step 7: Frontend (minimal)

### 7a. `apps/web/app/api/auth/[...path]/route.ts`
The `POST` handler only allows `"logout"`. Allow `"drive/disconnect"` too:
```ts
// Forwards only the browser actions that change auth state: sign-out and Drive disconnect.
const postPaths = new Set(["logout", "drive/disconnect"]);
...
const endpoint = path.join("/");
if (!postPaths.has(endpoint)) return new Response(null, { status: 404 });
return proxySignIn(request, endpoint);
```
Update the comment above `POST`.

### 7b. `apps/web/lib/api/auth.ts`
Add:
```ts
// Removes Killobyte's Google Drive permission for the signed-in account.
export async function disconnectGoogleDrive() {
  const response = await fetch("/api/auth/drive/disconnect", { method: "POST" });
  if (!response.ok) throw new Error("Drive disconnect failed.");
}
```
Do **not** add any UI that calls it.

### Verification
From the repo root: `npm run lint` and `npm run build`.

---

## Step 8: Tests

### 8a. Fix `apps/api/test/optimization.integration.test.ts`
- Around line 60, the mock `readDriveAccess` returns `{ accessToken, expiresAt, canUpload }`. Change it to a `readDriveConnection` returning `{ refreshToken: "test", canUpload: true }`, and pass it wherever the old one was passed (`compressionWorker.runNextJob(...)`).
- Around lines 164–165, replace the `describeDriveAccess` assertions with:
  ```ts
  assert.equal(authService.describeDriveConnection(null).status, "not-connected");
  assert.equal(authService.describeDriveConnection({ refreshToken: "test", canUpload: false }).status, "limited");
  assert.equal(authService.describeDriveConnection({ refreshToken: "test", canUpload: true }).status, "connected");
  ```
- If the test calls `meService.readAccount(userId, something)`, drop the second argument.
- Search the file for `accessToken`, `expiresAt` and `driveAccess`, and update every remaining use.
- Add one test: a worker run where the mocked `compressImage` throws `Object.assign(new Error("invalid_grant"), { response: { data: { error: "invalid_grant" } } })`. Assert that the job ends with `error.needsReconnect === true`. Mock `driveCredentialService.forgetDriveConnection` with `test.mock.method` and assert it was called once with the job's user ID.

### 8b. New `apps/api/test/drive-credential.test.ts`
Use `node:test` and `node:assert/strict` like `test/auth.token.test.ts`. At the top, set `process.env.DRIVE_TOKEN_KEY = crypto.randomBytes(32).toString("base64");` **before** requiring the encryption module. Tests:
1. `decryptToken(encryptToken("1//abc"))` returns `"1//abc"`.
2. Encrypting the same text twice gives different output (random IV).
3. Changing one character in the cipher-text part makes `decryptToken` throw.
4. A string without the `v1.` prefix throws.
5. With `DRIVE_TOKEN_KEY` set to a 16-byte key, `assertEncryptionKeyConfigured()` throws. Restore the key afterwards.
6. `isDriveAuthorizationError` returns true for `{ status: 401 }`, for an Error whose `response.data.error` is `"invalid_grant"`, and for `new Error("invalid_grant")`, and false for `{ status: 403 }` and `new Error("boom")`.

Add the script to `apps/api/package.json`: `"test:drive-credential": "tsx test/drive-credential.test.ts"`.

### Verification
In `apps/api`:
```
npm run typecheck
npm run build
npm run test:auth
npm run test:drive-credential
npm run test:integration      # needs MONGODB_URI. If it is not available, say so in your report instead of skipping silently.
npm run test:auth:integration # same note
```
From the repo root: `npm run lint` and `npm run build`.

---

## Final checks before you report back

Run each search and confirm the result:
- `grep -rn "driveAccess" apps/api/src`: no results.
- `grep -rn "expiresAt" apps/api/src`: no results.
- `grep -rn "accessToken" apps/api/src`: no results.
- `grep -rn "=== 401" apps/api/src`: no results.
- `grep -rn "access_type" apps/api/src`: exactly one result, in `auth.repository.ts`.
- No `console.log`/`console.error` prints a token or a whole error object.
- Every new or changed function has a purpose comment directly above it.
- No new frontend file exceeds 300 lines.
- `git status` shows only the files listed in section 2, all unstaged.

## What to report to the user
1. A short list of the changed files and what changed in each.
2. The output of every verification command (pass or fail). If something could not run, say why.
3. These manual steps for the user:
   - Add `DRIVE_TOKEN_KEY` to `apps/api/.env` (give the generation command).
   - Every existing user must click "Connect Google Drive" once after deploy, because no refresh token is stored for them yet.
   - While the Google Cloud consent screen is in **Testing** mode, refresh tokens expire after **7 days**. Publish the app to **In production** to remove that limit.
   - Add the production callback URL (`https://<domain>/api/auth/google/callback`) under **Authorized redirect URIs** in Google Cloud Console.
4. A manual test to try: connect Drive, start a large batch, close the browser, and confirm in MongoDB (`optimizationJobs`) or by reopening the job page more than 1 hour later that the job kept running.
