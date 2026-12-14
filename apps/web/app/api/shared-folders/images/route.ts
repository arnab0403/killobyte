import type { NextRequest } from "next/server";
import { proxyDriveBackendWithSession } from "@/lib/api/drive-backend";

// Lists one page of the images the user shared with Killobyte's service account.
export async function GET(request: NextRequest) {
  const page = request.nextUrl.searchParams.get("page") ?? "1";
  if (!/^\d{1,4}$/.test(page)) {
    return Response.json({ message: "Send page as a number." }, { status: 400 });
  }
  return proxyDriveBackendWithSession(request, `/api/shared-folders/images?page=${page}`);
}
