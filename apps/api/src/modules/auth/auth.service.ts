import crypto = require("node:crypto");
import authRepository = require("./auth.repository");
import userRepository = require("../user/user.repository");
import type { AuthUser, DriveAccess, GoogleSignInAttempt } from "./auth.types";

const googleIdentityScopes = ["openid", "email", "profile"];
// Allows reading files so their thumbnails can be shown and their contents compressed.
const driveReadScope = "https://www.googleapis.com/auth/drive.readonly";
// Allows creating files and changing only the ones this app created, never the originals.
const driveFileScope = "https://www.googleapis.com/auth/drive.file";
const signInAttemptLifetimeMs = 10 * 60_000;

// Prepares a Google login with the requested scopes and values unique to this sign-in attempt.
async function beginGoogleSignIn(redirectUri: string, includeDriveAccess: boolean) {
  // State matches the callback to this browser. Nonce matches the ID token to this attempt.
  const state = crypto.randomBytes(32).toString("hex");
  const nonce = crypto.randomBytes(32).toString("hex");
  const { url, codeVerifier } = await authRepository.createGoogleAuthorization({
    redirectUri,
    scopes: includeDriveAccess
      ? [...googleIdentityScopes, driveReadScope, driveFileScope]
      : googleIdentityScopes,
    state,
    nonce,
  });

  // PKCE uses the saved verifier during the code exchange to prove this app started the request.
  const attempt: GoogleSignInAttempt = { state, nonce, codeVerifier, startedAt: Date.now() };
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

// Keeps the access token only when the user actually granted permission to read Drive.
function readDriveAccess(tokens: {
  scope?: string | undefined;
  access_token?: string | null | undefined;
  expiry_date?: number | null | undefined;
}): DriveAccess | null {
  const grantedScopes = tokens.scope?.split(" ") ?? [];
  if (!grantedScopes.includes(driveReadScope) || !tokens.access_token || !tokens.expiry_date) {
    return null;
  }

  return {
    accessToken: tokens.access_token,
    expiresAt: tokens.expiry_date,
    canUpload: grantedScopes.includes(driveFileScope),
  };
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
  };
  return { user, driveAccess: readDriveAccess(tokens) };
}

// Describes the current permission without returning the access token to the browser.
function describeDriveAccess(driveAccess: DriveAccess | undefined) {
  if (!driveAccess) return { connected: false, status: "not-connected" as const };
  if (driveAccess.expiresAt <= Date.now()) return { connected: false, status: "expired" as const };
  if (!driveAccess.canUpload) return { connected: false, status: "limited" as const };
  return { connected: true, status: "connected" as const };
}

export = { beginGoogleSignIn, matchesSignInAttempt, completeGoogleSignIn, describeDriveAccess };
