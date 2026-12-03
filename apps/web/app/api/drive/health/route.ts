import { proxyDriveBackendJson } from "@/lib/api/drive-backend";

// Exposes the Express health response through the frontend origin.
export async function GET() {
  return proxyDriveBackendJson("/api/health");
}
