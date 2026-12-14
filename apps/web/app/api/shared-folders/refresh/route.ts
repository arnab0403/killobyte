import type { NextRequest } from "next/server";
import { proxyDriveBackendWithSession } from "@/lib/api/drive-backend";

// Looks again at what the user shared with Killobyte, for the Refresh button.
export async function POST(request: NextRequest) {
  return proxyDriveBackendWithSession(request, "/api/shared-folders/refresh");
}
