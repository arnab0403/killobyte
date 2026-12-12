import type { NextRequest } from "next/server";
import { readAuthenticationCookieHeader } from "@/lib/api/session-cookie";
import { buildDriveBackendUrl } from "@/lib/api/drive-backend";

// Paths that send the browser to or from Google, so failures must redirect instead of returning JSON.
const redirectPaths = new Set(["google", "google/drive", "google/callback"]);
const signInPaths = new Set([...redirectPaths, "session"]);
const postPaths = new Set(["logout", "drive/disconnect"]);

// Keeps login on the web origin while forwarding only the session cookie to Express.
async function proxySignIn(request: NextRequest, path: string) {
  try {
    const backendUrl = buildDriveBackendUrl(`/api/auth/${path}`);
    if (path === "google/callback") {
      for (const key of ["code", "state", "error"]) {
        const value = request.nextUrl.searchParams.get(key);
        if (value !== null) backendUrl.searchParams.set(key, value);
      }
    }
    if (path === "google/drive") {
      // jobId returns a reconnected user to their job; access=file starts the shared-folder trial's per-file connection.
      for (const key of ["jobId", "access"]) {
        const value = request.nextUrl.searchParams.get(key);
        if (value) backendUrl.searchParams.set(key, value);
      }
    }

    const headers = new Headers({ "X-Forwarded-Proto": request.nextUrl.protocol.slice(0, -1) });
    const sessionCookie = readAuthenticationCookieHeader(request);
    const origin = request.headers.get("Origin");
    if (sessionCookie) headers.set("Cookie", sessionCookie);
    if (origin && request.method === "POST") headers.set("Origin", origin);

    const upstream = await fetch(backendUrl, {
      method: request.method,
      headers,
      cache: "no-store",
      redirect: "manual",
    });

    const responseHeaders = new Headers({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
    for (const key of ["Content-Type", "Location"]) {
      const value = upstream.headers.get(key);
      if (value) responseHeaders.set(key, value);
    }
    for (const cookie of upstream.headers.getSetCookie()) responseHeaders.append("Set-Cookie", cookie);

    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch {
    const headers = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };
    if (redirectPaths.has(path)) {
      return new Response(null, { status: 302, headers: { ...headers, Location: "/connect?login=unavailable" } });
    }
    return Response.json({ error: "Sign-in service unavailable." }, { status: 502, headers });
  }
}

// Exposes only the sign-in, callback, and session lookup endpoints to the browser.
export async function GET(request: NextRequest, context: RouteContext<"/api/auth/[...path]">) {
  const { path } = await context.params;
  const endpoint = path.join("/");
  if (!signInPaths.has(endpoint)) return new Response(null, { status: 404 });
  return proxySignIn(request, endpoint);
}

// Forwards only the signed-in browser's sign-out and Drive disconnect actions.
export async function POST(request: NextRequest, context: RouteContext<"/api/auth/[...path]">) {
  const { path } = await context.params;
  const endpoint = path.join("/");
  if (!postPaths.has(endpoint)) return new Response(null, { status: 404 });
  return proxySignIn(request, endpoint);
}
