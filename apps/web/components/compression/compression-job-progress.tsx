"use client";

import Link from "next/link";
import { AnimatedButton } from "@/components/motion/animated-action";
import { ProgressFill } from "@/components/motion/progress-fill";
import { connectGoogleDriveForJob } from "@/lib/api/auth";
import { isActiveCompressionJob, type CompressionJobStatus } from "@/lib/api/compression-jobs";
import { formatBytes } from "@/lib/format-bytes";
import { CompressionJobSkeleton } from "./compression-job-skeleton";
import { JobImageList, readJobImageRows } from "./job-image-list";
import { useCompressionJob } from "./use-compression-job";
import { useStartCompressionJob } from "./use-start-compression-job";
import { useFreeAllowance } from "./use-free-allowance";

const statusLabels: Record<CompressionJobStatus, string> = {
  queued: "Queued",
  running: "Compressing images",
  completed: "Compression complete",
  partial: "Partially completed",
  failed: "Compression failed",
};

// Restores a durable job from the URL and updates its progress and results in place.
export function CompressionJobProgress({ jobId }: { jobId: string }) {
  const { job, message } = useCompressionJob(jobId);
  const { startJob, isStarting, error } = useStartCompressionJob();
  const { allowance } = useFreeAllowance();

  if (!job) {
    if (!message) return <CompressionJobSkeleton />;

    return (
      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Compression progress</h1>
        <p role="status" className="text-sm">{message}</p>
        <Link href="/activity" className="w-fit text-sm font-semibold ui-accent-ink">View activity</Link>
      </div>
    );
  }

  const active = isActiveCompressionJob(job.status);
  const processed = job.succeeded + job.failed;
  const percent = job.requested ? Math.floor((processed / job.requested) * 100) : 0;
  const rows = readJobImageRows(job);
  const bytesSaved = job.results.reduce(
    // Counts savings only for copies that were saved to Drive.
    (total, result) => total + (result.success ? result.originalBytes - result.optimizedBytes : 0),
    0,
  );
  const retryImages = rows.filter(
    // Leaves the saved copies alone when retrying a finished job.
    (row) => row.status === "Failed" || row.status === "Not processed",
  );
  const stillNeedsUpgrade = job.error?.needsUpgrade && allowance?.plan !== "premium";

  // Submits the failed or interrupted images as a separate job with its own progress.
  function retryFailedImages() {
    const images = retryImages.map(
      // Sends only the file IDs and display names required to create a job.
      ({ id, name }) => ({ id, name }),
    );
    void startJob(images);
  }

  // Returns the user to this job when Drive permission is renewed.
  function reconnectDrive() {
    connectGoogleDriveForJob(jobId);
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">{statusLabels[job.status]}</h1>
        <Link href="/gallery" className="text-sm font-semibold ui-accent-ink">Back to gallery</Link>
      </header>

      <section aria-label="Batch progress" className="flex flex-col gap-3 rounded-2xl border bg-background p-5 shadow-sm">
        <p aria-live="polite" className="text-base font-semibold tabular-nums text-foreground">
          {percent}% complete <span aria-hidden="true">·</span> {processed} of {job.requested} images processed
        </p>
        <ProgressFill label="Batch completion" value={percent} trackClassName="h-2" />
        <p className="text-sm tabular-nums">{job.succeeded} saved · {job.failed} failed</p>
        {active && <p className="text-sm">You can refresh or leave this page while compression continues.</p>}
        {job.succeeded > 0 && <p className="text-sm">{formatBytes(bytesSaved)} saved in optimized copies.</p>}
        {message && <p role="status" className="text-sm">{message}</p>}
        {job.error && <p role="alert" className="text-sm text-destructive">{job.error.message}</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error.message}</p>}
        {(stillNeedsUpgrade || error?.needsUpgrade) && (
          <Link href="/payments" className="w-fit text-sm font-semibold ui-accent-ink">View premium plans</Link>
        )}
        {!active && (
          <div className="flex flex-wrap gap-3">
            {(job.error?.needsReconnect || error?.needsReconnect) && (
              <AnimatedButton variant="secondary" onClick={reconnectDrive}>Reconnect Google Drive</AnimatedButton>
            )}
            {retryImages.length > 0 && !stillNeedsUpgrade && (
              <AnimatedButton onClick={retryFailedImages} disabled={isStarting} aria-busy={isStarting}>
                {isStarting ? "Starting…" : `Retry ${retryImages.length} ${retryImages.length === 1 ? "image" : "images"}`}
              </AnimatedButton>
            )}
          </div>
        )}
      </section>

      <JobImageList rows={rows} />
    </div>
  );
}
