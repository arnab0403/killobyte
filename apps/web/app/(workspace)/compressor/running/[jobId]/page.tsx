import type { Metadata } from "next";
import { Suspense } from "react";
import { CompressionJobProgress } from "@/components/compression/compression-job-progress";
import { CompressionJobSkeleton } from "@/components/compression/compression-job-skeleton";

export const metadata: Metadata = { title: "Compression Progress — Killobyte" };

type CompressionJobPageProps = { params: Promise<{ jobId: string }> };

// Lets the shared navigation shell show a placeholder before the job URL resolves.
export default function CompressionJobPage({ params }: CompressionJobPageProps) {
  return (
    <Suspense fallback={<CompressionJobSkeleton />}>
      <CompressionJobFromUrl params={params} />
    </Suspense>
  );
}

// Resolves the job ID inside Suspense so direct links and refreshes open the same job.
async function CompressionJobFromUrl({ params }: CompressionJobPageProps) {
  const { jobId } = await params;
  return <CompressionJobProgress key={jobId} jobId={jobId} />;
}
