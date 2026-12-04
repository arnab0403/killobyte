import type { NextRequest } from "next/server";
import { proxyDriveBackendWithSession } from "@/lib/api/drive-backend";

// Starts a durable compression job through the signed-in Express API.
export async function POST(request: NextRequest) {
  return proxyDriveBackendWithSession(request, "/api/image-compression/jobs");
}
