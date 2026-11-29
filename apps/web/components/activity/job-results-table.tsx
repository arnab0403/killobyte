import { ArrowUpDown, Download, Eye, Image as ImageIcon, ListFilter } from "lucide-react";
import {
  completedJob,
  getSavingsPercent,
  processedFiles,
  type ProcessedFile,
} from "./activity-data";

// Small ghost button for the per-file actions.
function RowActionButton({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className="flex size-7 items-center justify-center rounded-md text-secondary transition-colors hover:bg-accent/10 hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent motion-reduce:transition-none"
    >
      {children}
    </button>
  );
}

// One processed file: name, conversion, sizes, savings, similarity score, and actions.
function ResultRow({ file }: { file: ProcessedFile }) {
  return (
    <tr className="group transition-colors even:bg-surface/30 hover:bg-accent/5 motion-reduce:transition-none">
      <td className="px-3 py-2.5">
        <div className="flex items-center gap-1.5">
          <ImageIcon className="size-[18px] text-[var(--border-strong)] transition-colors group-hover:text-foreground" />
          <div className="flex flex-col">
            <span className="max-w-xs truncate text-[13px] font-medium text-foreground">
              {file.fileName}
            </span>
            <span className="text-[11px] text-secondary">{file.folder}</span>
          </div>
        </div>
      </td>
      <td className="px-3 py-2.5">
        <span className="rounded border bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground">
          {file.conversion}
        </span>
      </td>
      <td className="px-3 py-1.5 text-right font-mono text-xs tabular-nums text-secondary">
        {file.originalMegabytes.toFixed(1)} MB
      </td>
      <td className="px-3 py-1.5 text-right font-mono text-xs tabular-nums font-semibold text-foreground">
        {file.compressedMegabytes.toFixed(2)} MB
      </td>
      <td className="px-3 py-1.5 text-right font-mono text-xs font-bold tabular-nums text-emerald-800">
        -{getSavingsPercent(file).toFixed(1)}%
      </td>
      <td className="px-3 py-1.5 text-center">
        <span className="rounded border bg-surface-muted px-2 py-0.5 font-mono text-[11px] text-foreground">
          {file.similarityScore}
        </span>
      </td>
      <td className="px-3 py-1.5 text-right">
        <div className="flex items-center justify-end gap-1">
          <RowActionButton label="View in Drive">
            <Eye className="size-4" />
          </RowActionButton>
          <RowActionButton label="Download compressed">
            <Download className="size-4" />
          </RowActionButton>
        </div>
      </td>
    </tr>
  );
}

const COLUMN_HEADINGS = [
  { label: "File Name", align: "text-left" },
  { label: "Codec", align: "text-left" },
  { label: "Original", align: "text-right" },
  { label: "Compressed", align: "text-right" },
  { label: "Savings", align: "text-right" },
  { label: "Quality (SSIM)", align: "text-center" },
  { label: "Actions", align: "text-right" },
];

// Table of the files in the batch with their size savings and quality scores.
export function JobResultsTable() {
  const hiddenFileCount = completedJob.fileCount - processedFiles.length;

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border bg-background shadow-sm">
      <div className="flex flex-col justify-between gap-2 border-b bg-background p-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <span className="text-[15px] font-semibold text-foreground">
            Batch Details ({completedJob.fileCount} Files)
          </span>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-900">
            All Clean
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-secondary">
          <div className="flex cursor-pointer items-center gap-1.5 rounded-lg border bg-surface px-2.5 py-1 transition-colors hover:bg-surface-muted">
            <ListFilter className="size-4" />
            <span>Filter: All formats</span>
          </div>
          <div className="flex cursor-pointer items-center gap-1.5 rounded-lg border bg-surface px-2.5 py-1 transition-colors hover:bg-surface-muted">
            <ArrowUpDown className="size-4" />
            <span>Sort: Highest Savings</span>
          </div>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b bg-surface text-xs text-secondary">
              {COLUMN_HEADINGS.map(({ label, align }) => (
                <th key={label} className={`px-3 py-2.5 font-medium ${align}`}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {processedFiles.map((file) => (
              <ResultRow key={file.fileName} file={file} />
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between border-t bg-surface p-2 text-[11px] text-secondary">
        <span>
          Showing {processedFiles.length} of {completedJob.fileCount} items ·{" "}
          {hiddenFileCount} files condensed
        </span>
        <button
          type="button"
          className="rounded border bg-background px-2.5 py-1 font-medium text-foreground transition-colors hover:bg-surface-muted"
        >
          View All {completedJob.fileCount} Entries
        </button>
      </div>
    </div>
  );
}
