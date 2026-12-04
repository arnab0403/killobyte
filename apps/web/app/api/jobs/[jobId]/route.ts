import type { NextRequest } from "next/server";
import { proxyDriveBackendWithSession } from "@/lib/api/drive-backend";

// Proxies live progress for the current account's requested job.
export async function GET(request: NextRequest, { params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  if (!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(jobId)) {
    return Response.json({ message: "This compression job could not be found." }, { status: 404 });
  }
  return proxyDriveBackendWithSession(request, `/api/jobs/${jobId}`);
}
