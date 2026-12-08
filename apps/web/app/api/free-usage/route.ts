import type { NextRequest } from "next/server";
import { proxyDriveBackendWithSession } from "@/lib/api/drive-backend";

// Returns the current visitor's free compression allowance.
export async function GET(request: NextRequest) {
  return proxyDriveBackendWithSession(request, "/api/free-usage");
}
