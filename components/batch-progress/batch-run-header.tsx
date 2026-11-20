import Link from "next/link";
import { ArrowRight, Pause, Play, X } from "lucide-react";
import { BATCH_NUMBER, TOTAL_FILES, WORKER_THREADS } from "./batch-progress-data";

type BatchRunHeaderProps = {
  isPaused: boolean;
  isComplete: boolean;
  onTogglePause: () => void;
};

// Page title, worker status badge, and the pause, cancel, or view-results controls.
export function BatchRunHeader({ isPaused, isComplete, onTogglePause }: BatchRunHeaderProps) {
  const badgeLabel = isComplete
    ? "Finished"
    : isPaused
      ? "Paused"
      : `WASM Worker Engine (${WORKER_THREADS} Threads Active)`;

  return (
    <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-[32px] font-semibold leading-10 tracking-tight">
            {isComplete ? "Finished" : "Compressing"} Batch #{BATCH_NUMBER}
          </h1>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-2.5 py-1 text-foreground">
            <span className="relative flex size-2">
              {!isPaused && !isComplete && (
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-75" />
              )}
              <span
                className={`relative inline-flex size-2 rounded-full ${
                  isComplete || isPaused ? "bg-secondary" : "bg-accent"
                }`}
              />
            </span>
            <span className="text-[11px] font-medium">{badgeLabel}</span>
          </div>
        </div>
        <p className="text-[13px]">
          Converting {TOTAL_FILES} images to WebP (82% Quality). Executing
          parallel client-side SIMD pipelines without network uploads.
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {isComplete ? (
          <Link href="/activity" className="ui-button h-9 min-h-0 gap-1.5 px-4 py-0 text-[13px] shadow-sm">
            <span>View Results</span>
            <ArrowRight className="size-4" />
          </Link>
        ) : (
          <>
            <button
              type="button"
              onClick={onTogglePause}
              className={`flex h-9 items-center gap-1.5 rounded-lg px-4 text-[13px] font-semibold shadow-sm transition-colors ${
                isPaused
                  ? "bg-primary text-primary-foreground hover:bg-tertiary"
                  : "bg-surface-muted text-foreground hover:bg-border"
              }`}
            >
              {isPaused ? <Play className="size-[18px]" /> : <Pause className="size-[18px]" />}
              <span>{isPaused ? "Resume Processing" : "Pause Processing"}</span>
            </button>
            <Link
              href="/compressor"
              className="flex h-9 items-center gap-1.5 rounded-lg bg-background px-4 text-[13px] font-semibold text-destructive shadow-sm transition-colors hover:bg-destructive/10"
            >
              <X className="size-[18px]" />
              <span>Cancel Batch</span>
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
