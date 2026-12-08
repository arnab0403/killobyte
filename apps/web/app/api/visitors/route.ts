import type { NextRequest } from "next/server";
import { proxyDriveBackendWithSession } from "@/lib/api/drive-backend";

// Records a visit from any page through the same-origin backend proxy.
export async function POST(request: NextRequest) {
  return proxyDriveBackendWithSession(request, "/api/visitors");
}
