import type { NextRequest } from "next/server";
import {
  buildDriveBackendUrl,
  proxyDriveBackendJson,
} from "@/lib/drive-backend";

// Lists Drive images through Express while forwarding supported pagination fields.
export async function GET(request: NextRequest) {
  const backendUrl = buildDriveBackendUrl("/api/images");
  const pageSize = request.nextUrl.searchParams.get("pageSize");
  const pageToken = request.nextUrl.searchParams.get("pageToken");
  if (pageSize) backendUrl.searchParams.set("pageSize", pageSize);
  if (pageToken) backendUrl.searchParams.set("pageToken", pageToken);
  return proxyDriveBackendJson(backendUrl);
}
