import type { NextRequest } from "next/server";
import { proxyBackendWithClientIp } from "@/lib/api/drive-backend";

// Sends the visitor's one-time code to Express, which completes the beta request when it is correct.
export async function POST(request: NextRequest) {
  return proxyBackendWithClientIp(request, "/api/beta/requests/verify");
}
