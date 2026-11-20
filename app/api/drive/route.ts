import { proxyDriveBackendJson } from "@/lib/drive-backend";

// Exposes the Express API directory through the frontend origin.
export async function GET() {
  return proxyDriveBackendJson("/");
}
