const DEFAULT_DRIVE_BACKEND_URL = "http://localhost:3001";

// Resolves a backend path against the configured Express service origin.
export function buildDriveBackendUrl(pathname: string) {
  const baseUrl = process.env.DRIVE_BACKEND_URL || DEFAULT_DRIVE_BACKEND_URL;
  return new URL(pathname, `${baseUrl.replace(/\/$/, "")}/`);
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
    return Response.json(
      {
        error: "BackendUnavailable",
        message:
          "The Google Drive service is unavailable. Start the Express server and try again.",
      },
      { status: 502 },
    );
  }
}
