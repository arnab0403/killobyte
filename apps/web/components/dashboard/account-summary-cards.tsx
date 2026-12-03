import { Images, HardDriveDownload, Activity } from "lucide-react";
import Link from "next/link";
import type { CurrentSession } from "@/lib/api/server-session";
import { formatBytes } from "@/lib/format-bytes";
import { compressionJobPath, isActiveCompressionJob } from "@/lib/api/compression-jobs";

// Shows only measured account totals and the last persisted batch state.
export function AccountSummaryCards({ stats, currentJob }: Pick<CurrentSession, "stats" | "currentJob">) {
  const jobLabel = currentJob
    ? {
        queued: "Queued",
        running: "Optimizing",
        completed: "Completed",
        partial: "Partially completed",
        failed: "Failed",
      }[currentJob.status]
    : "No jobs yet";

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <section className="flex flex-col gap-3 rounded-2xl border bg-background p-5 shadow-sm">
        <Images aria-hidden="true" className="size-5 ui-accent-ink" />
        <p className="text-sm">Images optimized</p>
        <strong className="text-3xl font-semibold tabular-nums">{stats.imagesOptimized}</strong>
      </section>
      <section className="flex flex-col gap-3 rounded-2xl border bg-background p-5 shadow-sm">
        <HardDriveDownload aria-hidden="true" className="size-5 ui-accent-ink" />
        <p className="text-sm">Size saved in optimized copies</p>
        <strong className="text-3xl font-semibold tabular-nums">{formatBytes(stats.totalBytesSaved)}</strong>
      </section>
      <section className="flex flex-col gap-3 rounded-2xl border bg-background p-5 shadow-sm">
        <Activity aria-hidden="true" className="size-5 ui-accent-ink" />
        <p className="text-sm">Latest job</p>
        <strong className="text-xl font-semibold">{jobLabel}</strong>
        {currentJob && (
          <Link href={compressionJobPath(currentJob.id)} className="text-sm font-semibold ui-accent-ink">
            {isActiveCompressionJob(currentJob.status) ? "View live progress" : "View job results"}
          </Link>
        )}
      </section>
    </div>
  );
}
