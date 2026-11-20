import { proxyDriveBackendJson } from "@/lib/drive-backend";

// Returns the current Google Drive connection status from the Express service.
export async function GET() {
  return proxyDriveBackendJson("/api/auth/status");
}
