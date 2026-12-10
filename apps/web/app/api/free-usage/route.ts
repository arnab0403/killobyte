import type { NextRequest } from "next/server";
import { proxyBackendWithClientIp } from "@/lib/api/drive-backend";

// Returns the current visitor's local-upload allowance.
export async function GET(request: NextRequest) {
  return proxyBackendWithClientIp(request, "/api/free-usage");
}
