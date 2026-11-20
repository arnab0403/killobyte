import { completedJob } from "./activity-data";
import { JobHeaderActions } from "./job-header-actions";

// Headline for the finished batch: status badge, job details, reclaimed space, and actions.
export function JobSummaryHeader() {
  const reclaimedMegabytes =
    completedJob.originalMegabytes - completedJob.compressedMegabytes;

  return (
    <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
      <div className="flex max-w-3xl flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border bg-surface-muted px-2.5 py-1 text-xs font-medium text-foreground">
            <span className="size-1.5 rounded-full bg-primary" />
            Batch #{completedJob.batchNumber} Complete
          </span>
          <span className="font-mono text-[11px] text-secondary">
            Job ID: {completedJob.jobId}
          </span>
          <span className="text-[11px] text-secondary">·</span>
          <span className="text-[11px] text-secondary">
            Elapsed: {completedJob.elapsedSeconds}s
          </span>
        </div>
        <h1 className="mt-1 text-[32px] font-semibold leading-10 tracking-tight">
          Compression Complete. Reclaimed {reclaimedMegabytes.toFixed(1)} MB of
          Google Drive space.
        </h1>
        <p className="text-[15px] leading-6">
          All {completedJob.fileCount} files were successfully optimized
          in-browser via WASM and atomically synced to your Google Drive.
          Pristine originals are preserved in{" "}
          <code className="rounded border bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] font-medium text-foreground">
            {completedJob.backupPath}
          </code>
          .
        </p>
      </div>
      <JobHeaderActions />
    </div>
  );
}
