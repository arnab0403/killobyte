"use client";

import { useEffect, useRef } from "react";
import { AlertCircle, CheckCircle2, ExternalLink, X } from "lucide-react";
import { AnimatedButton, AnimatedLink } from "@/components/motion/animated-action";
import type { DriveImageResult } from "@/lib/drive-types";
import { connectGoogleDrive } from "@/lib/api/auth";
import { formatFileSize } from "./gallery-data";
import type { CompressionError } from "./use-image-compression";

type CompressionResultsProps = {
  results: DriveImageResult[];
  error: CompressionError | null;
  onDismiss: () => void;
};

// Adds up the space the compressed copies save compared with their originals.
function totalSavedBytes(results: DriveImageResult[]) {
  return results.reduce(
    (total, result) => (result.success ? total + result.originalBytes - result.optimizedBytes : total),
    0,
  );
}

// One image's outcome: the size change and a Drive link, or the reason it was left alone.
function CompressionResultRow({ result }: { result: DriveImageResult }) {
  const Icon = result.success ? CheckCircle2 : AlertCircle;

  return (
    <li className="flex items-start gap-2.5 border-t py-2.5 text-sm">
      <Icon
        aria-hidden="true"
        className={`mt-0.5 size-4 shrink-0 ${result.success ? "text-emerald-700" : "text-destructive"}`}
      />
      <div className="min-w-0 flex-1">
        <span className="block truncate font-medium">{result.name}</span>
        <span className="text-xs text-secondary">
          {result.success
            ? `${formatFileSize(result.originalBytes)} → ${formatFileSize(result.optimizedBytes)} · ${result.savingPercent}% smaller`
            : result.error}
        </span>
      </div>
      {result.success && result.webViewLink && (
        <a
          href={result.webViewLink}
          target="_blank"
          rel="noreferrer"
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold ui-accent-ink"
        >
          Open in Drive
          <ExternalLink aria-hidden="true" className="size-3.5" />
        </a>
      )}
    </li>
  );
}

// Summary of the last compression run, shown above the images.
export function CompressionResults({ results, error, onDismiss }: CompressionResultsProps) {
  const panelRef = useRef<HTMLElement>(null);
  const savedCount = results.filter((result) => result.success).length;

  // Brings the results into view, since the Compress button sits at the bottom of the screen.
  useEffect(() => {
    panelRef.current?.focus();
  }, []);

  return (
    <section
      ref={panelRef}
      tabIndex={-1}
      aria-label="Compression results"
      className="scroll-mt-24 rounded-xl border bg-background p-4 shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">
            {savedCount} compressed {savedCount === 1 ? "copy" : "copies"} saved
          </h2>
          {savedCount > 0 && (
            <p className="text-sm">
              The copies in your Drive&rsquo;s “optimise” folder are{" "}
              {formatFileSize(totalSavedBytes(results))} smaller in total. Your originals are unchanged.
            </p>
          )}
        </div>
        <AnimatedButton variant="icon" aria-label="Dismiss results" onClick={onDismiss} className="min-h-8 w-8">
          <X className="size-4" />
        </AnimatedButton>
      </div>

      {error && (
        <div role="alert" className="mt-3 flex flex-wrap items-center gap-3 text-sm text-destructive">
          <span>{error.message}</span>
          {error.needsReconnect && (
            <AnimatedButton onClick={connectGoogleDrive}>Connect Google Drive</AnimatedButton>
          )}
        </div>
      )}

      {results.length > 0 && (
        <ul className="mt-3 max-h-72 overflow-y-auto">
          {results.map((result) => (
            <CompressionResultRow key={result.sourceFileId} result={result} />
          ))}
        </ul>
      )}
      {savedCount > 0 && <AnimatedLink href="/dashboard" className="mt-4">View updated totals</AnimatedLink>}
    </section>
  );
}
