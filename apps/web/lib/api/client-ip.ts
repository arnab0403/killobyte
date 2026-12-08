import "server-only";

import { isIP } from "node:net";
import type { NextRequest } from "next/server";

// Reads only an IP header explicitly designated as trusted by the deployment ingress.
export function readClientIp(request: NextRequest) {
  if (process.env.NODE_ENV === "development") return "127.0.0.1";

  const headerName = process.env.TRUSTED_CLIENT_IP_HEADER?.toLowerCase();
  if (!headerName) return null;
  const rawValue = request.headers.get(headerName);
  const candidate = headerName === "x-forwarded-for" ? rawValue?.split(",").at(-1)?.trim() : rawValue?.trim();
  return candidate && isIP(candidate) ? candidate : null;
}
