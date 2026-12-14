import assert = require("node:assert/strict");
import test = require("node:test");
import authRepository = require("../src/modules/auth/auth.repository");
import authService = require("../src/modules/auth/auth.service");

const identityScopes = ["openid", "email", "profile"];
const driveReadScope = "https://www.googleapis.com/auth/drive.readonly";
const driveFileScope = "https://www.googleapis.com/auth/drive.file";
const refreshToken = "1//test-refresh-token";

type AuthorizationOptions = Parameters<typeof authRepository.createGoogleAuthorization>[0];

// Captures the scopes each sign-in would send to Google, without reading real OAuth credentials.
async function captureAuthorization(start: () => Promise<unknown>) {
  const original = authRepository.createGoogleAuthorization;
  const requests: AuthorizationOptions[] = [];
  // Records the request and returns a fake Google URL.
  authRepository.createGoogleAuthorization = async (options) => {
    requests.push(options);
    return { url: "https://accounts.google.com/test", codeVerifier: "test-verifier" };
  };
  try {
    const result = await start();
    return { request: requests[0]!, result };
  } finally {
    authRepository.createGoogleAuthorization = original;
  }
}

// Confirms the existing flows still ask Google for exactly the permissions they did before the trial.
async function verifyExistingScopesUnchanged() {
  const signIn = await captureAuthorization(() => authService.beginGoogleSignIn("http://localhost/cb", false));
  assert.deepEqual(signIn.request.scopes, identityScopes);

  const drive = await captureAuthorization(() => authService.beginGoogleSignIn("http://localhost/cb", true));
  assert.deepEqual(drive.request.scopes, [...identityScopes, driveReadScope, driveFileScope]);
  const { attempt } = drive.result as Awaited<ReturnType<typeof authService.beginGoogleSignIn>>;
  assert.equal(attempt.driveAccess, undefined);
}

// Confirms the trial asks only for per-file Drive access and marks its attempt.
async function verifyTrialScopes() {
  const trial = await captureAuthorization(() =>
    authService.beginGoogleSignIn("http://localhost/cb", true, { driveAccess: "file" }),
  );
  assert.deepEqual(trial.request.scopes, [...identityScopes, driveFileScope]);
  const { attempt } = trial.result as Awaited<ReturnType<typeof authService.beginGoogleSignIn>>;
  assert.equal(attempt.driveAccess, "file");
}

// Confirms the full flow still rejects a grant without drive.readonly, so the gallery is never half-connected.
function verifyFullGrantRules() {
  const fullScope = `openid ${driveReadScope} ${driveFileScope}`;
  assert.ok(authService.readDriveGrant({ scope: fullScope, refresh_token: refreshToken }));
  assert.equal(authService.readDriveGrant({ scope: `openid ${driveFileScope}`, refresh_token: refreshToken }), null);
  assert.equal(authService.readDriveGrant({ scope: fullScope, refresh_token: null }), null);
}

// Confirms the trial accepts a per-file grant and still requires a refresh token for background jobs.
function verifyTrialGrantRules() {
  const grant = authService.readDriveGrant({ scope: `openid ${driveFileScope}`, refresh_token: refreshToken }, "file");
  assert.deepEqual(grant, { refreshToken, canUpload: true, scopes: ["openid", driveFileScope] });
  assert.equal(authService.readDriveGrant({ scope: `openid ${driveFileScope}`, refresh_token: "" }, "file"), null);
  assert.equal(authService.readDriveGrant({ scope: `openid ${driveReadScope}`, refresh_token: refreshToken }, "file"), null);
}

test("sign-in and full Drive connection keep their original scopes", verifyExistingScopesUnchanged);
test("the per-file trial asks only for drive.file", verifyTrialScopes);
test("the full flow still requires drive.readonly", verifyFullGrantRules);
test("the trial accepts drive.file grants with a refresh token", verifyTrialGrantRules);
