import type { NextRequest } from "next/server";
import { proxyDriveBackendWithSession } from "@/lib/api/drive-backend";

// Fetches a short-lived Google Picker token for the signed-in account (drive.file trial only).
export async function GET(request: NextRequest) {
  return proxyDriveBackendWithSession(request, "/api/drive-picker/token");
}
