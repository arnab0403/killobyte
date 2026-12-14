import crypto = require("node:crypto");
import authRepository = require("./auth.repository");
import driveCredentialService = require("../drive-credential/drive-credential.service");
import driveClient = require("../shared/drive-client");
import userRepository = require("../user/user.repository");
import type { DriveConnection } from "../drive-credential/drive-credential.types";
import type { AuthUser, DriveAccessMode, GoogleSignInAttempt } from "./auth.types";

const googleIdentityScopes = ["openid", "email", "profile"];
// Allows reading files so their thumbnails can be shown and their contents compressed.
const driveReadScope = "https://www.googleapis.com/auth/drive.readonly";
// Allows creating files and changing only the ones this app created, never the originals.
const driveFileScope = "https://www.googleapis.com/auth/drive.file";
const signInAttemptLifetimeMs = 10 * 60_000;

type SignInOptions = {
  loginHint?: string;
  driveAccess?: DriveAccessMode;
};

// Chooses the Google permissions for identity-only sign-in, the full Drive flow, or the per-file trial.
function selectScopes(includeDrive: boolean, driveAccess: DriveAccessMode) {
  if (!includeDrive) return googleIdentityScopes;
  if (driveAccess === "file") return [...googleIdentityScopes, driveFileScope];
  return [...googleIdentityScopes, driveReadScope, driveFileScope];
}

// Prepares a Google login; a known account can skip the chooser during the Drive step.
async function beginGoogleSignIn(redirectUri: string, includeDrive: boolean, options: SignInOptions = {}) {
  const { loginHint, driveAccess = "full" } = options;
  // State matches the callback to this browser. Nonce matches the ID token to this attempt.
  const state = crypto.randomBytes(32).toString("hex");
  const nonce = crypto.randomBytes(32).toString("hex");
  const { url, codeVerifier } = await authRepository.createGoogleAuthorization({
    redirectUri,
    scopes: selectScopes(includeDrive, driveAccess),
    state,
    nonce,
    offlineAccess: includeDrive,
    ...(includeDrive && loginHint ? { loginHint } : {}),
  });

  // PKCE uses the saved verifier during the code exchange to prove this app started the request.
  const attempt: GoogleSignInAttempt = { state, nonce, codeVerifier, startedAt: Date.now() };
  if (includeDrive && driveAccess === "file") attempt.driveAccess = "file";
  return { url, attempt };
}

// Accepts callbacks that match a pending attempt from this browser and arrive within ten minutes.
function matchesSignInAttempt(
  attempt: GoogleSignInAttempt | undefined,
  state: unknown,
): attempt is GoogleSignInAttempt {
  return Boolean(
    attempt && state === attempt.state && Date.now() - attempt.startedAt <= signInAttemptLifetimeMs,
  );
}

// Accepts a long-lived grant only when Google returned the Drive permission the attempt asked for:
// reading every file in the full flow, or per-file access in the trial.
function readDriveGrant(tokens: {
  scope?: string | undefined;
  refresh_token?: string | null | undefined;
}, driveAccess: DriveAccessMode = "full"): (DriveConnection & { scopes: string[] }) | null {
  const scopes = tokens.scope?.trim().split(/\s+/) ?? [];
  const refreshToken = tokens.refresh_token;
  const requiredScope = driveAccess === "file" ? driveFileScope : driveReadScope;
  if (!scopes.includes(requiredScope) || !refreshToken?.trim()) {
    return null;
  }

  return {
    refreshToken,
    canUpload: scopes.includes(driveFileScope),
    scopes,
  };
}

// Records why a Drive connection was refused (an unticked permission or no long-lived token), without any token value.
function logMissingDriveGrant(tokens: { scope?: string | null | undefined; refresh_token?: string | null | undefined }, driveAccess: DriveAccessMode) {
  const grantedScopes = tokens.scope?.trim().split(/\s+/).map((scope) => scope.replace("https://www.googleapis.com/auth/", "")) ?? [];
  console.warn(
    `Drive grant refused (${driveAccess} access): Google granted [${grantedScopes.join(", ")}]; `
    + `refresh token ${tokens.refresh_token ? "present" : "missing"}.`,
  );
}

// Checks that the verified Google token belongs to this attempt and maps it to a Killobyte user.
async function completeGoogleSignIn(
  redirectUri: string,
  code: string,
  attempt: GoogleSignInAttempt,
) {
  const { identity, tokens } = await authRepository.exchangeGoogleCode(redirectUri, code, attempt.codeVerifier);
  if (!identity?.sub || identity.nonce !== attempt.nonce || !identity.email || !identity.email_verified) {
    throw new Error("Google did not verify the sign-in identity.");
  }
  if (attempt.expectedUserId && identity.sub !== attempt.expectedUserId) {
    throw new Error("DriveAccountMismatch");
  }

  const profile = await userRepository.upsertUser({
    _id: identity.sub,
    email: identity.email,
    name: identity.name || identity.email,
    avatarUrl: identity.picture || null,
  });
  if (!profile) throw new Error("The signed-in user could not be saved.");
  const user: AuthUser = {
    id: profile._id,
    email: profile.email,
    name: profile.name,
    avatarUrl: profile.avatarUrl,
    plan: profile.plan === "premium" ? "premium" : "free",
  };
  const driveGrant = attempt.expectedUserId ? readDriveGrant(tokens, attempt.driveAccess ?? "full") : null;
  if (attempt.expectedUserId && !driveGrant) {
    logMissingDriveGrant(tokens, attempt.driveAccess ?? "full");
    throw new Error("DriveGrantMissing");
  }
  if (driveGrant) {
    await driveCredentialService.storeRefreshToken(user.id, driveGrant.refreshToken, driveGrant.scopes, driveGrant.canUpload);
  }
  return { user, driveConnected: Boolean(driveGrant) };
}

// Exposes the user's Drive permissions without sending credentials to the browser.
function describeDriveConnection(connection: DriveConnection | null) {
  if (!connection) return { connected: false, status: "not-connected" as const };
  if (!connection.canUpload) return { connected: false, status: "limited" as const };
  return { connected: true, status: "connected" as const };
}

// Decides whether a freshly signed-in user should continue straight to Drive consent.
async function needsDriveConnection(userId: string) {
  const connection = await driveCredentialService.readDriveConnection(userId);
  return describeDriveConnection(connection).status !== "connected";
}

// Revokes the Google grant and clears the stored credential for an explicit disconnect.
async function disconnectDrive(userId: string) {
  const connection = await driveCredentialService.readDriveConnection(userId);
  if (!connection) return;

  try {
    await driveClient.revokeRefreshToken(connection.refreshToken);
  } catch {
    console.warn("Google did not confirm the Drive revocation.");
  }
  await driveCredentialService.forgetDriveConnection(userId, connection.refreshToken);
}

export = {
  beginGoogleSignIn,
  matchesSignInAttempt,
  readDriveGrant,
  completeGoogleSignIn,
  describeDriveConnection,
  needsDriveConnection,
  disconnectDrive,
};
