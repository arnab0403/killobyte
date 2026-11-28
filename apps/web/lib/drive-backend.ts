import type { NextRequest } from "next/server";
import { readSessionCookieHeader } from "./session-cookie";

const DEFAULT_DRIVE_BACKEND_URL = "http://localhost:3001";

// Resolves a backend path against the configured Express service origin.
export function buildDriveBackendUrl(pathname: string) {
  const baseUrl = process.env.DRIVE_BACKEND_URL || DEFAULT_DRIVE_BACKEND_URL;
  return new URL(pathname, `${baseUrl.replace(/\/$/, "")}/`);
}

// Forwards a signed-in request to Express and returns its response unchanged.
export async function proxyDriveBackendWithSession(request: NextRequest, pathname: string) {
  try {
    const headers = new Headers();
    const sessionCookie = readSessionCookieHeader(request);
    if (sessionCookie) headers.set("Cookie", sessionCookie);
    // Express checks the browser's Origin and reads the JSON body on requests that change data.
    if (request.method === "POST") {
      for (const key of ["Origin", "Content-Type"]) {
        const value = request.headers.get(key);
        if (value) headers.set(key, value);
      }
    }

    const upstreamResponse = await fetch(buildDriveBackendUrl(pathname), {
      method: request.method,
      headers,
      body: request.method === "POST" ? await request.text() : null,
      cache: "no-store",
    });

    const responseHeaders = new Headers();
    for (const key of ["Content-Type", "Cache-Control"]) {
      const value = upstreamResponse.headers.get(key);
      if (value) responseHeaders.set(key, value);
    }
    return new Response(upstreamResponse.body, { status: upstreamResponse.status, headers: responseHeaders });
  } catch {
    return backendUnavailableResponse();
  }
}

// Explains to the browser that the Express service could not be reached.
function backendUnavailableResponse() {
  return Response.json(
    {
      error: "BackendUnavailable",
      message:
        "The Google Drive service is unavailable. Start the Express server and try again.",
    },
    { status: 502 },
  );
}

// Proxies a JSON request to Express while preserving its status and response body.
export async function proxyDriveBackendJson(
  target: string | URL,
  requestInit: RequestInit = {},
) {
  try {
    const headers = new Headers(requestInit.headers);
    headers.set("Accept", "application/json");
    const upstreamResponse = await fetch(
      typeof target === "string" ? buildDriveBackendUrl(target) : target,
      {
        ...requestInit,
        headers,
        cache: "no-store",
      },
    );
    return new Response(await upstreamResponse.text(), {
      status: upstreamResponse.status,
      headers: {
        "Cache-Control": "no-store",
        "Content-Type": "application/json",
      },
    });
  } catch {
    return backendUnavailableResponse();
  }
}
