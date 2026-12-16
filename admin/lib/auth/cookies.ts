import "server-only";

import { cookies } from "next/headers";
import { sessionLifetimeSeconds } from "./token";

const sessionCookieName = "killobyte_admin_session";

// Reads the signed session from the current request.
export async function readSessionCookie() {
  return (await cookies()).get(sessionCookieName)?.value;
}

// Keeps the browser signed in. Page scripts and other sites cannot use the cookie, and production needs HTTPS.
export async function writeSessionCookie(token: string) {
  (await cookies()).set(sessionCookieName, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: sessionLifetimeSeconds,
  });
}

// Signs the browser out.
export async function clearSessionCookie() {
  (await cookies()).delete(sessionCookieName);
}
