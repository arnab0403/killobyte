import type { NextRequest } from "next/server";
import { proxyDriveBackendWithSession } from "@/lib/api/drive-backend";

// Streams a preview of one of the user's shared images; the server refuses files outside their own shares.
export async function GET(request: NextRequest, { params }: { params: Promise<{ fileId: string }> }) {
  const { fileId } = await params;
  if (!/^[\w-]{1,200}$/.test(fileId)) return new Response(null, { status: 404 });
  return proxyDriveBackendWithSession(request, `/api/shared-folders/thumbnails/${fileId}`);
}
