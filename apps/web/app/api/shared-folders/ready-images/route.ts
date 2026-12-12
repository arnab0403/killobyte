import type { NextRequest } from "next/server";
import { proxyDriveBackendWithSession } from "@/lib/api/drive-backend";

// Lists every ready shared image (up to one job), so "Select all" covers all pages.
export async function GET(request: NextRequest) {
  return proxyDriveBackendWithSession(request, "/api/shared-folders/ready-images");
}
