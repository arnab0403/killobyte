import type { NextRequest } from "next/server";
import { cookies } from "next/headers";

const authenticationCookies = ["killobyte_session", "killobyte_auth"];

// Forwards only the JWT and its matching server session from a browser request.
export function readAuthenticationCookieHeader(request: NextRequest) {
  const values = authenticationCookies.flatMap((name) => {
    const cookie = request.cookies.get(name);
    return cookie ? [`${name}=${encodeURIComponent(cookie.value)}`] : [];
  });
  return values.length ? values.join("; ") : null;
}

// Reads the same cookies while rendering a private page on the Next.js server.
export async function readServerAuthenticationCookieHeader() {
  const cookieStore = await cookies();
  const values = authenticationCookies.flatMap((name) => {
    const cookie = cookieStore.get(name);
    return cookie ? [`${name}=${encodeURIComponent(cookie.value)}`] : [];
  });
  return values.length ? values.join("; ") : null;
}
