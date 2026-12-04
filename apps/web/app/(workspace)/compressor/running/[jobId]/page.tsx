import type { Metadata } from "next";
import { CompressionJobProgress } from "@/components/compression/compression-job-progress";

export const metadata: Metadata = { title: "Compression Progress — Killobyte" };

// Uses the durable job ID so direct links and refreshes restore the same progress.
export default async function CompressionJobPage({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  return <CompressionJobProgress key={jobId} jobId={jobId} />;
}
