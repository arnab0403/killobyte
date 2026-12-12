import type { NextRequest } from "next/server";
import { proxyDriveBackendWithSession } from "@/lib/api/drive-backend";

// Tells the shared-folder page where to share, how many images are known, and whether copies can be saved.
export async function GET(request: NextRequest) {
  return proxyDriveBackendWithSession(request, "/api/shared-folders/status");
}
