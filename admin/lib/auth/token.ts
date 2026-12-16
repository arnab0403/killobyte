import "server-only";

import { jwtVerify, SignJWT, type JWTPayload } from "jose";
import { isAdminEmail, readRequiredSetting } from "../config";

const issuer = "killobyte-admin";
const minimumSecretLength = 32;

export const sessionLifetimeSeconds = 8 * 60 * 60;
export const signInLifetimeSeconds = 10 * 60;

export type AdminSession = { email: string; name: string };
export type SignInAttempt = { state: string; nonce: string; codeVerifier: string };

// Reads the signing key and refuses one that is short enough to guess.
function readSigningKey() {
  const secret = readRequiredSetting("ADMIN_SESSION_SECRET");
  if (secret.length < minimumSecretLength) throw new Error("ADMIN_SESSION_SECRET must have at least 32 characters.");
  return new TextEncoder().encode(secret);
}

// Signs values for one purpose, so a sign-in token can never be used as a session.
function signToken(values: JWTPayload, purpose: string, lifetimeSeconds: number) {
  return new SignJWT(values)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(issuer)
    .setAudience(purpose)
    .setIssuedAt()
    .setExpirationTime(`${lifetimeSeconds}s`)
    .sign(readSigningKey());
}

// Returns a token's values only when its signature, purpose and expiry are all valid.
async function verifyToken(token: string | undefined, purpose: string) {
  if (!token) return null;
  const signingKey = readSigningKey();
  try {
    const { payload } = await jwtVerify(token, signingKey, { algorithms: ["HS256"], issuer, audience: purpose });
    return payload;
  } catch {
    return null;
  }
}

// Creates the cookie value that keeps an admin signed in.
export function signSession(session: AdminSession) {
  return signToken({ email: session.email, name: session.name }, "session", sessionLifetimeSeconds);
}

// Reads a session and rechecks the allowlist, so removing an email ends its access without waiting for expiry.
export async function verifySession(token: string | undefined): Promise<AdminSession | null> {
  const payload = await verifyToken(token, "session");
  if (typeof payload?.email !== "string" || typeof payload.name !== "string") return null;
  return isAdminEmail(payload.email) ? { email: payload.email, name: payload.name } : null;
}

// Keeps the values that tie Google's answer to the browser that started signing in.
export function signSignInAttempt(attempt: SignInAttempt) {
  return signToken(attempt, "sign-in", signInLifetimeSeconds);
}

// Reads a pending sign-in from the same browser.
export async function verifySignInAttempt(token: string | undefined): Promise<SignInAttempt | null> {
  const payload = await verifyToken(token, "sign-in");
  const { state, nonce, codeVerifier } = payload ?? {};
  if (typeof state !== "string" || typeof nonce !== "string" || typeof codeVerifier !== "string") return null;
  return { state, nonce, codeVerifier };
}
