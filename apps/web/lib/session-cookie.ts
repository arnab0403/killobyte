import type { NextRequest } from "next/server";

const sessionCookieName = "killobyte_session";

// Builds the Cookie header for Express so no other browser cookies are forwarded.
export function readSessionCookieHeader(request: NextRequest) {
  const sessionCookie = request.cookies.get(sessionCookieName);
  return sessionCookie ? `${sessionCookieName}=${encodeURIComponent(sessionCookie.value)}` : null;
}
