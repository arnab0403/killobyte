# Task: Ask for Google Drive permission right after sign-in (one click, two Google screens)

You are working in the Killobyte monorepo at `d:\practice\killobyte\killobyte-frontend`.
- Backend: `apps/api` (Express 5, TypeScript, CommonJS with `import x = require("...")` syntax, MongoDB, `googleapis`).
- Frontend: `apps/web` (Next.js; read `node_modules/next/dist/docs/` before touching any Next.js API).

Read `AGENTS.md` at the repo root first and follow every rule in it. The most important rules for this task:
- Add a short comment **directly above every function, handler, callback and helper** you create or change. The comment says *why the function exists*, not just its name. Update existing comments when behavior changes.
- Backend modules keep HTTP handling in `*.controller.ts`, business rules in `*.service.ts`, and database or Google access in `*.repository.ts`.
- Do **not** edit `apps/web/app/globals.css`. Reuse existing classes only.
- Keep every frontend component file at or below 300 lines.
- Do **not** stage or commit anything. Leave all changes uncommitted.
- Follow the existing code style exactly: `import x = require("...")` imports and `export = { ... }` exports in `apps/api`, two-space indentation, double quotes, semicolons.

Work through the steps **in order**. After each step, run that step's checks and fix every error before moving on.

---

## 1. Background

### How sign-in works today

1. On `/connect` the user clicks **Continue with Google**. The browser goes to `/api/auth/google`. The backend asks Google only for `openid email profile`. Google redirects back to `/api/auth/google/callback`, the backend signs the user in and redirects to **`/dashboard`**.
2. On the dashboard, `DriveConnectionCard` shows **Connect Drive**. Clicking it goes to `/api/auth/google/drive`. That sends the user to Google **a second time**, asking for `drive.readonly` + `drive.file` with offline access and `prompt=consent select_account`. The callback stores the refresh token and redirects to **`/gallery`**.

So a new user has to click twice and pick their Google account twice.

### What we want (Option B)

The user clicks **Continue with Google** once. Right after Google confirms who they are, if this account has no working Drive connection, the backend **immediately** sends the browser to Google's Drive permission screen for the **same account**, without stopping at the dashboard and without showing the account chooser again. The user still sees two Google screens, but has nothing to click on Killobyte in between.

```
/connect ──click──▶ Google (pick account, identity only)
                         │
                         ▼
           /api/auth/google/callback  (user is now signed in)
                         │
        ┌────────────────┴─────────────────┐
  Drive already "connected"        Drive not connected / limited
        │                                  │
        ▼                                  ▼
   /dashboard              Google Drive consent screen (login_hint = user's email,
                           no account chooser, prompt=consent, offline access)
                                           │
                     ┌─────────────────────┼──────────────────────┐
                  Allow                 Cancel / deny       Something fails
                     │                     │                      │
                     ▼                     ▼                      ▼
                 /gallery      /dashboard?drive=declined   /dashboard?drive=failed
```

### Decisions already made (do not change them)

- Keep the current scopes exactly: identity sign-in asks for `openid email profile`; the Drive step asks for `drive.readonly` + `drive.file`. Do **not** combine them into a single Google screen. Do **not** add Google Picker.
- The chained Drive step happens on **every** identity sign-in when the account's Drive status is not `"connected"` (that is, `"not-connected"` or `"limited"`). An account that is already connected goes straight to `/dashboard`.
- The chained Drive step uses `login_hint=<user email>` and `prompt=consent` (**no** `select_account`) so Google skips the account chooser and always returns a refresh token.
- The existing dashboard **Connect Drive** / **Reconnect Drive** button and the job "reconnect" flow (`/api/auth/google/drive`, `?jobId=`) stay exactly as they are, including `prompt=consent select_account`.
- If anything goes wrong while *starting* the chained Drive step (Google config missing, database error), the user is already signed in, so send them to `/dashboard`, **never** to `/connect?login=failed`.
- If the user cancels the Drive screen, or Google returns without `drive.readonly`, show a calm "declined" message on the dashboard, not a generic failure.
- No change to `apps/web/lib/api/auth.ts`, the Next.js auth proxy route, or the session/JWT logic.

---

## 2. Files you will touch

Change:
- `apps/api/src/modules/auth/auth.repository.ts`: accept an optional `loginHint`.
- `apps/api/src/modules/auth/auth.service.ts`: pass `loginHint` through, and add `needsDriveConnection`.
- `apps/api/src/modules/auth/auth.controller.ts`: chain into Drive consent after identity sign-in, and add the `declined` reason.
- `apps/api/test/auth.integration.test.ts`: cover the new redirects.
- `apps/web/app/(workspace)/dashboard/page.tsx`: show a message for `?drive=declined`.
- `apps/web/components/auth/permission-list.tsx`: tell users Drive permission is asked next.
- `AGENTS.md`: update the signed-in journey line (one line only).

Do not create new backend files. Do not touch any other file unless a typecheck error forces you to, and if it does, explain why in your final summary.

---

## 3. Step 1: Repository: support `loginHint`

File: `apps/api/src/modules/auth/auth.repository.ts`

1. Add an optional field to `GoogleAuthorizationOptions`:
   ```ts
   loginHint?: string;
   ```
2. In `createGoogleAuthorization`, destructure `loginHint` and change how the `prompt` options are built. The rules:
   - `offlineAccess === false` → unchanged: `{ prompt: "select_account" }`.
   - `offlineAccess === true` and **no** `loginHint` → unchanged: `{ access_type: "offline", prompt: "consent select_account", include_granted_scopes: true }`.
   - `offlineAccess === true` **and** `loginHint` → `{ access_type: "offline", prompt: "consent", include_granted_scopes: true, login_hint: loginHint }`.

   `login_hint` is a supported field of `generateAuthUrl` options in `googleapis`. Do **not** add it with `url.searchParams.set`.

   Keep it readable. Extract a small helper above `createGoogleAuthorization`, for example:
   ```ts
   // Chooses Google's prompt options: identity sign-in lets the user pick an account, a Drive
   // request always shows consent so Google returns a refresh token, and a chained Drive request
   // skips the account chooser because the account is already known.
   function buildPromptOptions(offlineAccess: boolean, loginHint: string | undefined) {
     if (!offlineAccess) return { prompt: "select_account" };
     const driveOptions = { access_type: "offline", include_granted_scopes: true };
     if (loginHint) return { ...driveOptions, prompt: "consent", login_hint: loginHint };
     return { ...driveOptions, prompt: "consent select_account" };
   }
   ```
   Then spread `...buildPromptOptions(offlineAccess, loginHint)` into `generateAuthUrl({...})` in place of the current ternary. Update the comment that says "Requests a fresh grant only when the user explicitly connects Drive" so it is still accurate, or remove it if the helper's comment now covers it.

   If TypeScript complains that `access_type` is typed as `string` instead of the literal union, add `as const` to the object literals; do not use `any`.

**Checks:** `npm run typecheck -w @killobyte/api`

---

## 4. Step 2: Service: pass the hint and decide whether Drive is needed

File: `apps/api/src/modules/auth/auth.service.ts`

1. Change `beginGoogleSignIn` to accept an optional third parameter and pass it on:
   ```ts
   async function beginGoogleSignIn(redirectUri: string, includeDrive: boolean, loginHint?: string) {
     ...
     const { url, codeVerifier } = await authRepository.createGoogleAuthorization({
       redirectUri,
       scopes: ...,          // unchanged
       state,
       nonce,
       offlineAccess: includeDrive,
       loginHint: includeDrive ? loginHint : undefined,
     });
   ```
   Update its comment to mention that a known account can be passed so Google skips the account chooser.

2. Add a new function (place it right after `describeDriveConnection`) and export it:
   ```ts
   // Decides whether a freshly signed-in user should be sent straight to Google's Drive consent screen.
   async function needsDriveConnection(userId: string) {
     const connection = await driveCredentialService.readDriveConnection(userId);
     return describeDriveConnection(connection).status !== "connected";
   }
   ```
   Add `needsDriveConnection` to the `export = { ... }` object.

**Checks:** `npm run typecheck -w @killobyte/api`

---

## 5. Step 3: Controller: chain into Drive consent, and add the `declined` reason

File: `apps/api/src/modules/auth/auth.controller.ts`

### 5a. Import the `AuthUser` type
It is already imported (`import type { AuthUser, GoogleSignInAttempt } from "./auth.types";`). Keep it.

### 5b. Add a helper inside `createAuthController`, after `startDriveConnect`

```ts
// Sends a user who just signed in straight to Google's Drive permission screen for the same
// account, so connecting Drive takes no extra click on the dashboard.
async function continueToDriveConsent(request: Request, response: Response, user: AuthUser) {
  const { url, attempt } = await authService.beginGoogleSignIn(redirectUri, true, user.email);
  attempt.expectedUserId = user.id;
  request.session.googleSignIn = attempt;
  await saveSession(request.session);
  response.redirect(url);
}
```

Why not reuse `redirectToGoogle`? It reads `request.authUser`, which is **not** set during the callback request (the user is signed in during that same request, after the middleware has already run). It also redirects to `/connect?login=unavailable` on failure, which is wrong for a signed-in user.

### 5c. Change `finishGoogleSignIn`

Make exactly these three changes and keep everything else:

**(1) Cancelled or empty callback.** Replace:
```ts
if (error || typeof code !== "string" || !code) {
  response.redirect(attempt.expectedUserId ? `${dashboardUrl}?drive=failed` : `${connectUrl}?login=failed`);
  return;
}
```
with logic that sends `?drive=declined` when `error === "access_denied"` on a Drive attempt, `?drive=failed` for any other Drive-attempt problem, and keeps `/connect?login=failed` for identity attempts. Extract a tiny helper if it keeps the code flat, for example:
```ts
// Maps Google's callback error on a Drive request to the message key the dashboard understands.
function describeDriveCallbackError(error: unknown) {
  return error === "access_denied" ? "declined" : "failed";
}
```
Put this helper at module level (above `createAuthController`), not inside it.

**(2) Chain to Drive consent after an identity sign-in.** Right after the line that sets the auth cookie (`response.cookie(authToken.authCookieName, ...)`) and **before** the existing `driveDestination` / `response.redirect(...)` lines, add:
```ts
if (!attempt.expectedUserId) {
  await redirectAfterIdentitySignIn(request, response, user);
  return;
}
```
and add this helper inside `createAuthController` (next to `continueToDriveConsent`):
```ts
// After identity sign-in, asks for Drive straight away unless this account is already connected.
// The user is signed in at this point, so any failure falls back to the dashboard instead of /connect.
async function redirectAfterIdentitySignIn(request: Request, response: Response, user: AuthUser) {
  try {
    if (await authService.needsDriveConnection(user.id)) {
      await continueToDriveConsent(request, response, user);
      return;
    }
  } catch {
    console.warn("Could not start the Drive permission step after sign-in.");
  }
  response.redirect(dashboardUrl);
}
```
Important details:
- This must run **after** `request.session.regenerate(...)`, `request.session.user = ...`, `saveSession(...)` and `response.cookie(...)`, so the browser receives the new session cookie and auth cookie together with the redirect to Google.
- Because the identity branch now returns early, the remaining line `response.redirect(driveConnected ? driveDestination : dashboardUrl);` only runs for Drive attempts. Simplify it to `response.redirect(driveDestination);` **only if** you are sure `driveConnected` is always `true` there (it is: `completeGoogleSignIn` throws `DriveGrantMissing` when a Drive attempt gets no grant). If you are unsure, leave it unchanged.

**(3) Map a missing Drive grant to `declined`.** In the `catch (callbackError)` block, the Drive branch currently maps `DriveAccountMismatch` → `account-mismatch` and everything else → `failed`. Add `DriveGrantMissing` → `declined` (this happens when the user unticks the "See and download your Drive files" box on Google's granular consent screen). Keep it readable, for example with a small module-level helper:
```ts
// Turns a Drive connection failure into the message key the dashboard shows.
function describeDriveFailure(callbackError: unknown) {
  const message = callbackError instanceof Error ? callbackError.message : "";
  if (message === "DriveAccountMismatch") return "account-mismatch";
  if (message === "DriveGrantMissing") return "declined";
  return "failed";
}
```

Update the comment above `finishGoogleSignIn` so it mentions that identity sign-ins continue to the Drive permission step.

### Sanity checklist for this step
- `startGoogleSignIn` and `startDriveConnect` are unchanged.
- The dashboard reconnect flow still uses `select_account` (no `loginHint` passed from `redirectToGoogle`).
- There is no way to loop: the chain only starts from an **identity** callback (`!attempt.expectedUserId`), and a Drive callback never chains again.

**Checks:** `npm run typecheck -w @killobyte/api` and `npm run test:auth -w @killobyte/api`

---

## 6. Step 4: Integration test

File: `apps/api/test/auth.integration.test.ts` (needs a local MongoDB at `mongodb://127.0.0.1:27017`, or `TEST_MONGODB_URI`).

The existing test signs in a user with no Drive credential. After your change, that callback redirects to Google instead of the dashboard, and building that URL calls `authRepository.createGoogleAuthorization`, which reads `credential.json`. So stub it the same way the test already stubs `exchangeGoogleCode`.

1. At the start of `verifyDatabaseBackedLogin`, next to the other env setup, add:
   ```ts
   process.env.DRIVE_TOKEN_KEY ||= crypto.randomBytes(32).toString("base64");
   ```
2. Next to the `exchangeGoogleCode` stub, save and replace `createGoogleAuthorization`:
   ```ts
   const createGoogleAuthorization = authRepository.createGoogleAuthorization;
   const authorizationRequests: Parameters<typeof createGoogleAuthorization>[0][] = [];
   // Records each Google redirect the API builds without reading real OAuth credentials.
   authRepository.createGoogleAuthorization = async (options) => {
     authorizationRequests.push(options);
     return { url: "https://accounts.google.com/test-drive-consent", codeVerifier: "drive-verifier" };
   };
   ```
   Restore it in the `finally` block next to `exchangeGoogleCode`.
3. Right after the existing `assert.equal(login.status, 302);`, add assertions that the identity login chained into Drive consent:
   ```ts
   assert.equal(login.headers.get("location"), "https://accounts.google.com/test-drive-consent");
   const driveRequest = authorizationRequests.at(-1);
   assert.equal(driveRequest?.offlineAccess, true);
   assert.equal(driveRequest?.loginHint, "first@example.com");
   assert.ok(driveRequest?.scopes.includes("https://www.googleapis.com/auth/drive.readonly"));
   ```
   Keep the existing `assert.equal(cookies.length, 2);`. If it fails, **investigate why** (it should still be one session cookie plus one auth cookie). Do not just change the number.
4. Right after `const headers = { Cookie: cookies.join("; ") };`, check that cancelling the Drive screen keeps the user signed in and shows `declined`:
   ```ts
   const declined = await fetch(
     `${origin}/api/auth/google/callback?error=access_denied&state=${driveRequest?.state}`,
     { headers, redirect: "manual" },
   );
   assert.equal(declined.status, 302);
   assert.equal(declined.headers.get("location"), "http://localhost:3000/dashboard?drive=declined");
   ```
   The existing `/api/me` assertions that follow prove the user is still signed in. Do not move them.
5. Before the logout block, add a second sign-in for an account that **already** has Drive, and assert that it goes straight to the dashboard without building a Google URL. First add this import at the top of the file, next to the other imports:
   ```ts
   import driveCredentialService = require("../src/modules/drive-credential/drive-credential.service");
   ```
   Then:
   ```ts
   await driveCredentialService.storeRefreshToken("google-account", "stored-refresh-token", [
     "https://www.googleapis.com/auth/drive.readonly",
     "https://www.googleapis.com/auth/drive.file",
   ], true);
   const requestsBefore = authorizationRequests.length;
   const secondAttempt = await fetch(`${origin}/seed`);
   const secondAttemptCookie = secondAttempt.headers.getSetCookie()[0]?.split(";")[0];
   if (!secondAttemptCookie) throw new Error("The second OAuth attempt did not create a session cookie.");
   const returningLogin = await fetch(`${origin}/api/auth/google/callback?code=test-code&state=test-state`, {
     headers: { Cookie: secondAttemptCookie },
     redirect: "manual",
   });
   assert.equal(returningLogin.status, 302);
   assert.equal(returningLogin.headers.get("location"), "http://localhost:3000/dashboard");
   assert.equal(authorizationRequests.length, requestsBefore);
   ```

**Checks:**
- `npm run typecheck -w @killobyte/api`
- `npm run test:auth -w @killobyte/api`
- `npm run test:auth:integration -w @killobyte/api` (start MongoDB first; if MongoDB is not available, say so clearly in your summary instead of skipping silently)
- `npm run test:drive-credential -w @killobyte/api`

---

## 7. Step 5: Dashboard message for `?drive=declined`

File: `apps/web/app/(workspace)/dashboard/page.tsx`

The page currently shows a nested ternary inside the alert. Replace it with a small helper at module level (above `DashboardPage`):

```ts
// Turns the ?drive= value from the OAuth callback into a message the user can act on.
function describeDriveError(driveError: string | string[]) {
  if (driveError === "account-mismatch") return "Choose the same Google account you used to sign in.";
  if (driveError === "declined") return "Drive access wasn’t granted. Connect Drive below when you’re ready to choose images.";
  return "Drive connection did not finish. Please try again.";
}
```

Use `{describeDriveError(driveError)}` inside the existing `<p role="alert" ...>`. Keep the existing classes and markup. Do not add new colors or styles.

**Checks:** `npm run lint` and `npm run build` (from the repo root).

---

## 8. Step 6: Tell users what happens next on the sign-in page

File: `apps/web/components/auth/permission-list.tsx`

Users will now see a second Google screen they didn't expect. Explain it **before** they click.

1. Keep `ALLOWED_ACCESS`, `NEVER_ACCESS` and `PermissionGroup` unchanged.
2. Inside `PermissionList`, after the two `<PermissionGroup ... />` elements and still inside the outer `div`, add one short paragraph using only existing classes already used in this file or nearby files (for example `text-sm leading-6 text-secondary`):

   > Next, Google asks for Drive access so you can choose images and save optimized copies. You can skip it and connect Drive later from your dashboard.

3. Update the comment above `PermissionList` to mention it also explains the Drive step that follows sign-in.

**Checks:** `npm run lint` and `npm run build`.

---

## 9. Step 7: Update `AGENTS.md` (one line)

In `AGENTS.md`, under "Application flow and file organization", replace only this line:

```
- Keep the signed-in journey in this order: Google sign-in, dashboard, Google Drive connection, image selection, optimization, and results.
```

with:

```
- Keep the signed-in journey in this order: Google sign-in, Google Drive connection (requested automatically right after sign-in when Drive is not connected), image selection, optimization, and results. Users who skip or fail the Drive step land on the dashboard, which must always offer a clear Connect Drive action.
```

Do not change anything else in `AGENTS.md`, especially the auto-generated Next.js block at the top.

---

## 10. Manual test (do this last, and describe the results in your summary)

Start the app: `npm run dev:api` and `npm run dev:web`, then open `http://localhost:3000/connect`.

To reset an account to "no Drive": while signed in, open the browser devtools console on any Killobyte page and run
`await fetch("/api/auth/drive/disconnect", { method: "POST" })`. Optionally also remove Killobyte at https://myaccount.google.com/permissions.

| # | Scenario | Expected |
|---|---|---|
| 1 | New or disconnected account clicks **Continue with Google** and picks an account | A second Google screen asks for Drive access **without** showing the account chooser again |
| 2 | Allow on the Drive screen | Lands on `/gallery` with images visible |
| 3 | Cancel on the Drive screen | Lands on `/dashboard` showing "Drive access wasn’t granted…" and the **Connect Drive** card |
| 4 | On Google's Drive screen, untick "See and download…" and continue | Lands on `/dashboard` with the "declined" message |
| 5 | Untick only the "create/edit files" box and continue | Lands on `/gallery`; the dashboard card says **Reconnect Google Drive** (status `limited`) |
| 6 | Sign out, then sign in again with an account that is already connected | Only the account-picker screen; lands on `/dashboard`, no Drive screen |
| 7 | Dashboard **Connect Drive** button (after scenario 3) | Still works; still shows the account chooser |
| 8 | Job "reconnect Drive" link on a running job | Still returns to `/compressor/running/<jobId>` |

---

## 11. Final summary you must give

When done, reply with:
1. Each file changed and a one-line description of the change.
2. The result of every check command (pass/fail, with error output for any failure you could not fix).
3. The result of each manual test row, or a clear note that you could not run it and why.
4. Confirmation that nothing was staged or committed (`git status` shows only unstaged changes).
