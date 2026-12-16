import "server-only";

import { cookies } from "next/headers";
import { readAdminOrigin } from "../config";
import { sessionLifetimeSeconds, signInLifetimeSeconds } from "./token";

const sessionCookieName = "killobyte_admin_session";
const signInCookieName = "killobyte_admin_sign_in";

// Hides cookies from page scripts and requires HTTPS wherever the dashboard itself uses it.
function cookieOptions(maxAge: number) {
  // Lax lets the sign-in cookie return with Google's redirect but not with other sites' form posts.
  return { httpOnly: true, sameSite: "lax" as const, secure: readAdminOrigin().startsWith("https:"), path: "/", maxAge };
}

// Reads the signed session from the current request.
export async function readSessionCookie() {
  return (await cookies()).get(sessionCookieName)?.value;
}

// Signs the browser in once Google has confirmed an admin.
export async function writeSessionCookie(token: string) {
  (await cookies()).set(sessionCookieName, token, cookieOptions(sessionLifetimeSeconds));
}

// Signs the browser out.
export async function clearSessionCookie() {
  (await cookies()).delete(sessionCookieName);
}

// Remembers the pending sign-in while the browser is at Google.
export async function writeSignInCookie(token: string) {
  (await cookies()).set(signInCookieName, token, cookieOptions(signInLifetimeSeconds));
}

// Reads and removes the pending sign-in, so one attempt can be completed only once by this browser.
export async function takeSignInCookie() {
  const cookieStore = await cookies();
  const token = cookieStore.get(signInCookieName)?.value;
  cookieStore.delete(signInCookieName);
  return token;
}
