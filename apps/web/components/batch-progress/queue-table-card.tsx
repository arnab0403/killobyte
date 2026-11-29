"use client";

import { useState } from "react";
import Image from "next/image";
import { FileText, Image as ImageIcon, LoaderCircle, SlidersHorizontal, Terminal } from "lucide-react";
import {
  TOTAL_FILES,
  getFileState,
  getStageLabel,
  sampleFiles,
  type BatchSnapshot,
  type FileStatus,
  type SampleFile,
} from "./batch-progress-data";

type FilterId = "all" | FileStatus;

// Square thumbnail for a file, or an icon when the file has no preview yet.
function FileThumbnail({ file }: { file: SampleFile }) {
  const PlaceholderIcon = file.placeholderIcon === "document" ? FileText : ImageIcon;

  return (
    <div className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-muted text-secondary">
      {file.thumbnailUrl ? (
        <Image
          src={file.thumbnailUrl}
          alt={file.fileName}
          fill
          unoptimized
          className="object-cover"
        />
      ) : (
        <PlaceholderIcon className="size-[18px]" />
      )}
    </div>
  );
}

// Table row for one file; its columns change as the file moves from queued to active to completed.
function QueueRow({ file, finishedFiles }: { file: SampleFile; finishedFiles: number }) {
  const { status, progressFraction } = getFileState(file, finishedFiles);
  const savedPercent = (1 - file.compressedMegabytes / file.originalMegabytes) * 100;

  const secondaryText =
    status === "completed"
      ? `${file.dimensions} · WebP Quality 82`
      : status === "active"
        ? `${file.dimensions} · Worker #${file.workerNumber}`
        : "Pending slot allocation";

  return (
    <tr
      className={`group transition-colors hover:bg-surface motion-reduce:transition-none ${
        status === "active" ? "bg-accent/5" : ""
      } ${status === "queued" ? "text-secondary" : ""}`}
    >
      <td className="px-3 py-2">
        <div className="flex items-center gap-2">
          <FileThumbnail file={file} />
          <div className="flex flex-col truncate">
            <span className="truncate text-[13px] font-semibold text-foreground">
              {file.fileName}
            </span>
            <span className="font-mono text-[11px] text-secondary">{secondaryText}</span>
          </div>
        </div>
      </td>

      <td className="px-3 py-2">
        {status === "completed" && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-900">
            <span className="size-1.5 rounded-full bg-emerald-600" />
            Completed
          </span>
        )}
        {status === "active" && (
          <div className="flex items-center gap-1.5">
            <LoaderCircle className="size-4 shrink-0 text-accent" />
            <span className="text-xs font-medium ui-accent-ink">
              {getStageLabel(progressFraction)}
            </span>
          </div>
        )}
        {status === "queued" && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-secondary">
            <span className="size-1.5 rounded-full bg-[var(--border-strong)]" />
            Queued
          </span>
        )}
      </td>

      <td className="px-3 py-2 font-mono text-[11px]">
        {status === "completed" ? (
          <div className="flex items-center gap-1.5">
            <span className="text-secondary line-through">
              {file.originalMegabytes.toFixed(1)} MB
            </span>
            <span className="text-secondary">→</span>
            <span className="font-semibold text-foreground">
              {file.compressedMegabytes.toFixed(1)} MB
            </span>
          </div>
        ) : (
          <span className="text-secondary">
            {file.originalMegabytes.toFixed(1)} MB
            {status === "active" && " → calc..."}
          </span>
        )}
      </td>

      <td className="px-3 py-2">
        {status === "completed" && (
          <span className="inline-flex items-center rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-emerald-900">
            -{savedPercent.toFixed(1)}%
          </span>
        )}
        {status === "active" && (
          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-surface-muted">
            <div
              className="h-full bg-accent"
              style={{ width: `${progressFraction * 100}%` }}
            />
          </div>
        )}
        {status === "queued" && (
          <span className="font-mono text-[11px] text-secondary">--</span>
        )}
      </td>

      <td className="px-3 py-2 text-right font-mono text-[11px] text-secondary">
        {status === "completed" && `${file.executionSeconds.toFixed(2)}s`}
        {status === "active" && `Live (T${file.workerNumber})`}
        {status === "queued" && "Standby"}
      </td>
    </tr>
  );
}

type QueueTableCardProps = {
  snapshot: BatchSnapshot;
};

// Filterable list of files in the batch, with an auto-sync switch and worker tools.
export function QueueTableCard({ snapshot }: QueueTableCardProps) {
  const [activeFilter, setActiveFilter] = useState<FilterId>("all");
  const [isAutoSyncOn, setIsAutoSyncOn] = useState(true);

  const filterTabs: { id: FilterId; label: string }[] = [
    { id: "all", label: `All (${TOTAL_FILES})` },
    { id: "active", label: `Processing (${snapshot.activeCount})` },
    { id: "completed", label: `Completed (${snapshot.doneCount})` },
    { id: "queued", label: `Pending (${snapshot.queuedCount})` },
  ];
  const visibleFiles = sampleFiles.filter(
    (file) =>
      activeFilter === "all" ||
      getFileState(file, snapshot.finishedFiles).status === activeFilter,
  );

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border bg-background shadow-sm">
      <div className="flex flex-col justify-between gap-2 p-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-1">
          {filterTabs.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveFilter(id)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors motion-reduce:transition-none ${
                id === activeFilter
                  ? "bg-primary text-primary-foreground"
                  : "bg-surface-muted text-secondary hover:bg-border"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-secondary">
          <span>Auto-sync back to Google Drive upon completion</span>
          <span className="relative inline-flex items-center">
            <input
              type="checkbox"
              checked={isAutoSyncOn}
              onChange={(event) => setIsAutoSyncOn(event.target.checked)}
              className="peer sr-only"
            />
            <span className="h-4 w-8 rounded-full bg-border transition-colors peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent" />
            <span className="absolute left-0.5 size-3 rounded-full bg-background shadow-sm transition-transform peer-checked:translate-x-4 motion-reduce:transition-none" />
          </span>
        </label>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="bg-surface text-[11px] uppercase tracking-wider text-secondary">
              <th className="px-3 py-2.5 font-medium">Source File</th>
              <th className="px-3 py-2.5 font-medium">Status &amp; Stage</th>
              <th className="px-3 py-2.5 font-medium">Size Differential</th>
              <th className="px-3 py-2.5 font-medium">Compression Ratio</th>
              <th className="px-3 py-2.5 text-right font-medium">Execution</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {visibleFiles.map((file) => (
              <QueueRow key={file.id} file={file} finishedFiles={snapshot.finishedFiles} />
            ))}
            {visibleFiles.length === 0 && (
              <tr>
                <td colSpan={5} className="px-3 py-8 text-center text-[13px] text-secondary">
                  No files in this stage right now.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between bg-surface px-3 py-2">
        <span className="font-mono text-[11px] text-secondary">
          libwebp-wasm v1.3.2 (SIMD multithreading enabled)
        </span>
        <div className="flex items-center gap-2 text-[11px] text-secondary">
          <button
            type="button"
            className="flex items-center gap-1 transition-colors hover:text-foreground"
          >
            <SlidersHorizontal className="size-3.5" />
            Worker Config
          </button>
          <span className="text-[10px]">•</span>
          <button
            type="button"
            className="flex items-center gap-1 transition-colors hover:text-foreground"
          >
            <Terminal className="size-3.5" />
            View Output Log
          </button>
        </div>
      </div>
    </div>
  );
}
