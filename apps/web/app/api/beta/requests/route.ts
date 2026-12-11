import type { NextRequest } from "next/server";
import { proxyBackendWithClientIp } from "@/lib/api/drive-backend";

// Sends a beta sign-up to Express, which emails the visitor a one-time code.
export async function POST(request: NextRequest) {
  return proxyBackendWithClientIp(request, "/api/beta/requests");
}
