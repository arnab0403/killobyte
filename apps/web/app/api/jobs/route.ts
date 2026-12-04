import type { NextRequest } from "next/server";
import { proxyDriveBackendWithSession } from "@/lib/api/drive-backend";

// Forwards job-history reads with the current browser's session cookie.
export async function GET(request: NextRequest) {
  return proxyDriveBackendWithSession(request, "/api/jobs");
}
