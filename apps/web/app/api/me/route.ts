import type { NextRequest } from "next/server";
import { proxyDriveBackendWithSession } from "@/lib/api/drive-backend";

// Forwards the signed-in account request to Express with only its session cookie.
export async function GET(request: NextRequest) {
  return proxyDriveBackendWithSession(request, "/api/me");
}
