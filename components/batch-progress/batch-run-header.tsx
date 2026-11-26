import { AnimatedButton, AnimatedLink } from "@/components/motion/animated-action";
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
          <div className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${
            isComplete ? "bg-emerald-100 text-emerald-900" : isPaused ? "bg-amber-100 text-amber-900" : "bg-accent/10 ui-accent-ink"
          }`}>
            <span className="relative flex size-2">
              {!isPaused && !isComplete && (
                <span className="absolute inline-flex size-full rounded-full bg-accent opacity-60 motion-safe:animate-ping" />
              )}
              <span
                className={`relative inline-flex size-2 rounded-full ${
                  isComplete ? "bg-emerald-600" : isPaused ? "bg-amber-600" : "bg-accent"
                }`}
              />
            </span>
            <span className="text-[11px] font-medium">{badgeLabel}</span>
          </div>
        </div>
        <p className="text-sm leading-6">
          Converting {TOTAL_FILES} images to WebP (82% Quality). Executing
          parallel client-side SIMD pipelines without network uploads.
        </p>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {isComplete ? (
          <AnimatedLink href="/activity" className="group">
            <span>View Results</span>
            <ArrowRight className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
          </AnimatedLink>
        ) : (
          <>
            <AnimatedButton
              variant={isPaused ? "primary" : "secondary"}
              onClick={onTogglePause}
              className="min-w-40 gap-1.5 px-3"
            >
              {isPaused ? <Play className="size-[18px]" /> : <Pause className="size-[18px]" />}
              <span>{isPaused ? "Resume Processing" : "Pause Processing"}</span>
            </AnimatedButton>
            <AnimatedLink
              variant="secondary"
              href="/compressor"
              className="gap-1.5 px-3 text-destructive hover:bg-destructive/5 hover:text-destructive"
            >
              <X className="size-[18px]" />
              <span>Cancel Batch</span>
            </AnimatedLink>
          </>
        )}
      </div>
    </div>
  );
}
