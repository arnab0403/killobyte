import type { NextRequest } from "next/server";
import { proxyBackendUpload } from "@/lib/api/drive-backend";

// Sends a visitor's own image to Express and returns the compressed copy, without sign-in.
export async function POST(request: NextRequest) {
  return proxyBackendUpload(request, "/api/local-compression");
}
