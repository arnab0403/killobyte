import Link from "next/link";
import type { JobRecord } from "@/lib/api/server-jobs";
import type { DriveImageResult } from "@/lib/drive-types";
import { formatBytes } from "@/lib/format-bytes";

// Formats a job time in the workspace's current local timezone.
function formatJobTime(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
}

// Shows the measured size change or error for one requested image.
function JobResultRow({ result }: { result: DriveImageResult }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 border-t py-3 text-sm">
      <span className="min-w-0 truncate font-medium text-foreground">{result.name}</span>
      <span className={result.success ? "text-secondary" : "text-destructive"}>
        {result.success
          ? `${formatBytes(result.originalBytes)} → ${formatBytes(result.optimizedBytes)}`
          : result.error}
      </span>
    </li>
  );
}

// Displays a persisted batch with its successful and failed image outcomes.
function JobCard({ job }: { job: JobRecord }) {
  const bytesSaved = job.results.reduce(
    (total, result) => total + (result.success ? result.originalBytes - result.optimizedBytes : 0),
    0,
  );

  return (
    <article className="rounded-2xl border bg-background p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold capitalize">{job.status === "partial" ? "Partially completed" : job.status}</h2>
          <p className="mt-1 text-xs">{formatJobTime(job.startedAt)}</p>
        </div>
        <div className="text-right text-sm">
          <p className="font-semibold text-foreground">{job.succeeded} of {job.requested} optimized</p>
          <p>{formatBytes(bytesSaved)} smaller in optimized copies</p>
        </div>
      </div>
      {job.results.length > 0 && (
        <ul className="mt-4">{job.results.map((result) => <JobResultRow key={result.sourceFileId} result={result} />)}</ul>
      )}
      {job.status === "running" && <p role="status" className="mt-3 text-sm">This job is still running. Refresh to see new results.</p>}
    </article>
  );
}

// Lists real jobs and gives new users a path to their Drive gallery.
export function JobHistory({ jobs }: { jobs: JobRecord[] }) {
  if (jobs.length === 0) {
    return (
      <div className="rounded-2xl border bg-background p-8 text-center">
        <h2 className="text-lg font-semibold">No optimization jobs yet</h2>
        <p className="mt-2 text-sm">Choose images in your Drive gallery to start a batch.</p>
        <Link href="/gallery" className="mt-4 inline-block text-sm font-semibold ui-accent-ink">Open Drive gallery</Link>
      </div>
    );
  }

  return <div className="flex flex-col gap-4">{jobs.map((job) => <JobCard key={job._id} job={job} />)}</div>;
}
