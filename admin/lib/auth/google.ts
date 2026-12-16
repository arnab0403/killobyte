import "server-only";

import { randomBytes } from "node:crypto";
import { CodeChallengeMethod, OAuth2Client } from "google-auth-library";
import { isAdminEmail, readAdminOrigin, readRequiredSetting } from "../config";
import type { AdminSession, SignInAttempt } from "./token";

// Creates the Google client for this dashboard's own OAuth credentials.
function createGoogleClient() {
  return new OAuth2Client({
    clientId: readRequiredSetting("GOOGLE_CLIENT_ID"),
    clientSecret: readRequiredSetting("GOOGLE_CLIENT_SECRET"),
    redirectUri: `${readAdminOrigin()}/api/auth/google/callback`,
  });
}

// Prepares Google's sign-in page, asking only for the account's name and email.
export async function beginGoogleSignIn() {
  const client = createGoogleClient();
  const { codeVerifier, codeChallenge } = await client.generateCodeVerifierAsync();
  if (!codeChallenge) throw new Error("The sign-in challenge could not be created.");
  const attempt: SignInAttempt = { state: randomBytes(32).toString("hex"), nonce: randomBytes(32).toString("hex"), codeVerifier };
  const url = new URL(client.generateAuthUrl({
    scope: ["openid", "email", "profile"],
    state: attempt.state,
    code_challenge_method: CodeChallengeMethod.S256,
    code_challenge: codeChallenge,
    prompt: "select_account",
  }));
  url.searchParams.set("nonce", attempt.nonce);
  return { url: url.href, attempt };
}

// Exchanges Google's code and returns the admin, or null when the verified account is not on the allowlist.
export async function finishGoogleSignIn(code: string, attempt: SignInAttempt): Promise<AdminSession | null> {
  const client = createGoogleClient();
  const { tokens } = await client.getToken({ code, codeVerifier: attempt.codeVerifier });
  if (!tokens.id_token) throw new Error("Google did not return an identity.");
  const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: readRequiredSetting("GOOGLE_CLIENT_ID") });
  const identity = ticket.getPayload();
  if (!identity?.email || !identity.email_verified || identity.nonce !== attempt.nonce) {
    throw new Error("Google did not verify the sign-in identity.");
  }
  return isAdminEmail(identity.email) ? { email: identity.email, name: identity.name || identity.email } : null;
}
