import { proxyDriveBackendJson } from "@/lib/drive-backend";

export const maxDuration = 300;

// Starts the Express optimization job using the backend's required POST method.
export async function POST() {
  return proxyDriveBackendJson("/api/images/optimize", { method: "POST" });
}
