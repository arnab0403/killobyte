import { ExternalLink } from "lucide-react";
import type { CompressionJob, CompressionJobImage } from "@/lib/api/compression-jobs";
import { isActiveCompressionJob } from "@/lib/api/compression-jobs";
import type { DriveImageResult } from "@/lib/drive-types";
import { formatBytes } from "@/lib/format-bytes";

type JobImageRow = CompressionJobImage & {
  status: "Queued" | "Compressing" | "Saved" | "Failed" | "Not processed";
  result: DriveImageResult | undefined;
};

const statusStyles: Record<JobImageRow["status"], string> = {
  Queued: "bg-surface-muted text-secondary",
  Compressing: "bg-accent/10 ui-accent-ink",
  Saved: "bg-emerald-50 text-emerald-900",
  Failed: "bg-destructive/10 text-destructive",
  "Not processed": "bg-surface-muted text-secondary",
};

// Joins the original selection with persisted results and the worker's current file.
export function readJobImageRows(job: CompressionJob): JobImageRow[] {
  const active = isActiveCompressionJob(job.status);
  const resultsById = new Map(job.results.map(
    // Matches each outcome to the image the user selected, even when its copy has another name.
    (result) => [result.sourceFileId, result] as const,
  ));
  const images = job.images ?? job.results.map(
    // Shows recorded results for jobs created before selections were persisted.
    (result) => ({ id: result.sourceFileId, name: result.name }),
  );

  // Turns stored worker state into one readable row for each selected image.
  function readRow(image: CompressionJobImage): JobImageRow {
    const result = resultsById.get(image.id);
    if (result) return { ...image, status: result.success ? "Saved" : "Failed", result };
    if (!active) return { ...image, status: "Not processed", result };
    return { ...image, status: image.id === job.currentFileId ? "Compressing" : "Queued", result };
  }

  return images.map(readRow);
}

// Shows the current status and the saved copy or failure details for every selected image.
export function JobImageList({ rows }: { rows: JobImageRow[] }) {
  if (rows.length === 0) return null;

  return (
    <section className="rounded-2xl border bg-background p-5 shadow-sm" aria-labelledby="job-images-title">
      <h2 id="job-images-title" className="text-base font-semibold">Images in this job</h2>
      <ul className="mt-3">
        {rows.map(
          // Uses the Drive source ID to keep each image row stable across progress updates.
          (row) => <ImageResultRow key={row.id} row={row} />,
        )}
      </ul>
    </section>
  );
}

// Shows that an image is being worked on right now: half a ring in the badge's text color, turning in place.
function HalfCircleSpinner() {
  return (
    <span
      aria-hidden="true"
      className="size-3 shrink-0 rounded-full border-2 border-current border-b-transparent border-l-transparent motion-safe:animate-spin"
    />
  );
}

// Gives the filename its own line on mobile and keeps the result details together below it.
function ImageResultRow({ row }: { row: JobImageRow }) {
  const { result, status } = row;
  const copyLink = result?.success
    ? result.webViewLink || `https://drive.google.com/open?id=${encodeURIComponent(result.outputFileId)}`
    : null;

  return (
    <li className="flex flex-wrap items-center gap-x-2 gap-y-2 border-t py-3 text-sm md:gap-x-4">
      <div className="contents md:block md:min-w-0 md:flex-1">
        <p className="w-full wrap-anywhere font-medium text-foreground">{row.name}</p>
        {result && (
          <p className="min-w-0 grow basis-24 text-xs">
            {result.success
              ? `${formatBytes(result.originalBytes)} → ${formatBytes(result.optimizedBytes)} · ${result.savingPercent}% smaller`
              : result.error}
          </p>
        )}
      </div>
      <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[status]}`}>
        {status === "Compressing" && <HalfCircleSpinner />}
        {status}
      </span>
      {copyLink && (
        <a href={copyLink} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold ui-accent-ink">
          Open copy in Drive <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
        </a>
      )}
    </li>
  );
}
