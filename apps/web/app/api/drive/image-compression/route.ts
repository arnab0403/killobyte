import type { NextRequest } from "next/server";
import { proxyDriveBackendWithSession } from "@/lib/api/drive-backend";

// Asks Express to compress the chosen images and save the copies to Drive.
export async function POST(request: NextRequest) {
  return proxyDriveBackendWithSession(request, "/api/image-compression");
}
