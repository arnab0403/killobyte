import "server-only";

import { createHmac } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";
import { readSecretSetting } from "../config";
import { readAdminCredentials } from "./credentials";

const issuer = "killobyte-admin";
const audience = "session";
const minimumSecretLength = 32;

export const sessionLifetimeSeconds = 8 * 60 * 60;

export type AdminSession = { adminId: string };

// Derives the signing key from the secret and the credentials, so changing either ends every existing session.
function readSigningKey() {
  const secret = readSecretSetting("ADMIN_SESSION_SECRET", minimumSecretLength);
  const { adminId, password } = readAdminCredentials();
  return createHmac("sha256", secret).update(JSON.stringify([adminId, password])).digest();
}

// Creates the cookie value that keeps the admin signed in.
export function signSession() {
  const { adminId } = readAdminCredentials();
  return new SignJWT({ adminId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(issuer)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime(`${sessionLifetimeSeconds}s`)
    .sign(readSigningKey());
}

// Returns the session only when its signature and expiry are valid.
export async function verifySession(token: string | undefined): Promise<AdminSession | null> {
  if (!token) return null;
  const signingKey = readSigningKey();
  try {
    const { payload } = await jwtVerify(token, signingKey, { algorithms: ["HS256"], issuer, audience });
    return typeof payload.adminId === "string" ? { adminId: payload.adminId } : null;
  } catch {
    return null;
  }
}
