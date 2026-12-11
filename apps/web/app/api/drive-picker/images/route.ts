import type { NextRequest } from "next/server";
import { proxyDriveBackendWithSession } from "@/lib/api/drive-backend";

// Checks the files picked in the Google Picker and reports which can be optimized (drive.file trial only).
export async function POST(request: NextRequest) {
  return proxyDriveBackendWithSession(request, "/api/drive-picker/images");
}
