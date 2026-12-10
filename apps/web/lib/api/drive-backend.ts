import "server-only";

import type { NextRequest } from "next/server";
import { readAuthenticationCookieHeader } from "./session-cookie";
import { readClientIp } from "./client-ip";

const DEFAULT_DRIVE_BACKEND_URL = "http://localhost:5001";

// Resolves a backend path against the configured Express service origin.
export function buildDriveBackendUrl(pathname: string) {
  const baseUrl = process.env.DRIVE_BACKEND_URL || DEFAULT_DRIVE_BACKEND_URL;
  return new URL(pathname, `${baseUrl.replace(/\/$/, "")}/`);
}

// Builds server-to-server headers, adding the authenticated IP only where it is needed.
function buildDriveProxyHeaders(request: NextRequest, clientIp: string | null) {
  const headers = new Headers();
  if (clientIp) {
    headers.set("X-Killobyte-Client-IP", clientIp);
    const proxySecret = process.env.WEB_PROXY_SHARED_SECRET?.trim();
    if (proxySecret) headers.set("X-Killobyte-Proxy-Secret", proxySecret);
  }

  const authenticationCookies = readAuthenticationCookieHeader(request);
  if (authenticationCookies) headers.set("Cookie", authenticationCookies);
  return headers;
}

// Forwards Drive and account requests without requiring a visitor IP address.
export function proxyDriveBackendWithSession(request: NextRequest, pathname: string) {
  return proxyBackendWithSession(request, pathname, false);
}

// Forwards visitor and local-allowance requests with an authenticated visitor IP.
export function proxyBackendWithClientIp(request: NextRequest, pathname: string) {
  return proxyBackendWithSession(request, pathname, true);
}

// Sends a session request to Express with a client IP only when the endpoint requires one.
async function proxyBackendWithSession(request: NextRequest, pathname: string, requiresClientIp: boolean) {
  try {
    const clientIp = requiresClientIp ? readClientIp(request) : null;
    if (requiresClientIp && !clientIp) return clientIpUnavailableResponse();
    const headers = buildDriveProxyHeaders(request, clientIp);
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
      redirect: "error", // Keeps the proxy credential on the configured backend origin.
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

// Streams an anonymous upload to Express, so Next.js never holds the whole file in memory.
export async function proxyBackendUpload(request: NextRequest, pathname: string) {
  try {
    const clientIp = readClientIp(request);
    if (!clientIp) return clientIpUnavailableResponse();
    const headers = buildDriveProxyHeaders(request, clientIp);
    // Express checks the Origin and accepts only supported content types.
    for (const key of ["Origin", "Content-Type"]) {
      const value = request.headers.get(key);
      if (value) headers.set(key, value);
    }

    // Node requires "duplex" for streamed request bodies, but the DOM types do not list it.
    const requestInit: RequestInit & { duplex: "half" } = {
      method: "POST",
      headers,
      body: request.body,
      duplex: "half",
      cache: "no-store",
      redirect: "error", // Keeps the proxy credential on the configured backend origin.
    };
    const upstreamResponse = await fetch(buildDriveBackendUrl(pathname), requestInit);

    const responseHeaders = new Headers();
    for (const key of ["Content-Type", "Cache-Control"]) {
      const value = upstreamResponse.headers.get(key);
      if (value) responseHeaders.set(key, value);
    }
    return new Response(upstreamResponse.body, { status: upstreamResponse.status, headers: responseHeaders });
  } catch {
    return backendUnavailableResponse("The compression service is unavailable. Try again in a moment.");
  }
}

// Prevents different visitors from being assigned one shared proxy address.
function clientIpUnavailableResponse() {
  return Response.json({ error: "ClientIpUnavailable", message: "Your address could not be determined. Try again." }, { status: 503 });
}

// Explains to the browser that the Express service could not be reached.
function backendUnavailableResponse(
  message = "The Google Drive service is unavailable. Start the Express server and try again.",
) {
  return Response.json({ error: "BackendUnavailable", message }, { status: 502 });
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
