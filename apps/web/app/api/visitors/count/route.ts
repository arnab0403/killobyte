import type { NextRequest } from "next/server";
import { proxyDriveBackendWithSession } from "@/lib/api/drive-backend";

// Exposes the aggregate unique visitor count through the web origin.
export async function GET(request: NextRequest) {
  return proxyDriveBackendWithSession(request, "/api/visitors/count");
}
