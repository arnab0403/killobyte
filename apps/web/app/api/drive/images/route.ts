import type { NextRequest } from "next/server";
import { proxyDriveBackendWithSession } from "@/lib/api/drive-backend";

// Lists one page of the signed-in user's Drive images through Express.
export async function GET(request: NextRequest) {
  const pageToken = request.nextUrl.searchParams.get("pageToken");
  const query = pageToken ? `?${new URLSearchParams({ pageToken })}` : "";
  return proxyDriveBackendWithSession(request, `/api/images${query}`);
}
