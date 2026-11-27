import crypto = require("node:crypto");
import authRepository = require("./auth.repository");
import type { AuthUser, GoogleSignInAttempt } from "./auth.types";

const googleIdentityScopes = ["openid", "email", "profile"];
const signInAttemptLifetimeMs = 10 * 60_000;

// Prepares a Google login with identity scopes and values unique to this sign-in attempt.
async function beginGoogleSignIn(redirectUri: string) {
  // State matches the callback to this browser. Nonce matches the ID token to this attempt.
  const state = crypto.randomBytes(32).toString("hex");
  const nonce = crypto.randomBytes(32).toString("hex");
  const { url, codeVerifier } = await authRepository.createGoogleAuthorization({
    redirectUri,
    scopes: googleIdentityScopes,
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

// Checks that the verified Google token belongs to this attempt and maps it to a Killobyte user.
async function completeGoogleSignIn(
  redirectUri: string,
  code: string,
  attempt: GoogleSignInAttempt,
): Promise<AuthUser> {
  const identity = await authRepository.readGoogleIdentity(redirectUri, code, attempt.codeVerifier);
  if (!identity?.sub || identity.nonce !== attempt.nonce || !identity.email || !identity.email_verified) {
    throw new Error("Google did not verify the sign-in identity.");
  }

  return { id: identity.sub, email: identity.email, name: identity.name || identity.email };
}

export = { beginGoogleSignIn, matchesSignInAttempt, completeGoogleSignIn };
