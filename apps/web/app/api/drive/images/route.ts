import type { NextRequest } from "next/server";
import { proxyDriveBackendWithSession } from "@/lib/api/drive-backend";

// Lists one page of the signed-in user's Drive images through Express, passing on only the paging values.
export async function GET(request: NextRequest) {
  const forwarded = new URLSearchParams();
  for (const name of ["pageToken", "limit"]) {
    const value = request.nextUrl.searchParams.get(name);
    if (value) forwarded.set(name, value);
  }
  const query = forwarded.size > 0 ? `?${forwarded}` : "";
  return proxyDriveBackendWithSession(request, `/api/images${query}`);
}
