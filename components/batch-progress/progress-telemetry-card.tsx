import { DatabaseZap } from "lucide-react";
import { ProgressFill } from "@/components/motion/progress-fill";
import {
  THROUGHPUT_FILES_PER_SECOND,
  formatClock,
  type BatchSnapshot,
} from "./batch-progress-data";

// Colored dot and count for one stage of the queue (done, active, or queued).
function QueueLegend({
  dotClassName,
  label,
  count,
}: {
  dotClassName: string;
  label: string;
  count: number;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className={`size-2 rounded-full ${dotClassName}`} />
      <span className="font-mono text-[11px] tabular-nums text-foreground">
        {count} {label}
      </span>
    </div>
  );
}

// One labelled time or rate reading below the progress bar.
function TelemetryReading({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <span className="text-[11px] text-secondary">{label}</span>
      <span className="font-mono text-[11px] font-semibold tracking-wider tabular-nums text-foreground">
        {value}
      </span>
    </div>
  );
}

type ProgressTelemetryCardProps = {
  snapshot: BatchSnapshot;
  elapsedMs: number;
  isPaused: boolean;
};

// Large progress gauge with queue counts, timing readings, and space reclaimed so far.
export function ProgressTelemetryCard({ snapshot, elapsedMs, isPaused }: ProgressTelemetryCardProps) {
  return (
    <div className="flex flex-col justify-between gap-6 rounded-xl border bg-background p-4 shadow-sm sm:p-6">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <div className="flex items-baseline gap-1">
            <span className="text-[40px] font-semibold leading-[48px] tracking-tighter tabular-nums text-foreground">
              {Math.floor(snapshot.progressPercent)}
            </span>
            <span className="text-[22px] font-light text-secondary">%</span>
          </div>
          <div className="flex items-center gap-3">
            <QueueLegend dotClassName="bg-emerald-600" label="Done" count={snapshot.doneCount} />
            <QueueLegend
              dotClassName={isPaused ? "bg-amber-600" : "bg-accent"}
              label={isPaused ? "Paused" : "Active"}
              count={snapshot.activeCount}
            />
            <QueueLegend
              dotClassName="bg-border"
              label="Queue"
              count={snapshot.queuedCount}
            />
          </div>
        </div>

        <ProgressFill
          label="Batch compression progress"
          value={snapshot.progressPercent}
          trackClassName="h-2.5 w-full"
          fillClassName={snapshot.isComplete ? "bg-emerald-600" : isPaused ? "bg-amber-600" : undefined}
          duration={0.1}
        />

        <div className="grid grid-cols-3 gap-2 pt-1.5">
          <TelemetryReading label="Elapsed" value={formatClock(elapsedMs / 1000)} />
          <TelemetryReading
            label="Est. Remaining"
            value={formatClock(snapshot.remainingSeconds)}
          />
          <TelemetryReading
            label="Throughput"
            value={`${THROUGHPUT_FILES_PER_SECOND.toFixed(2)} img/s`}
          />
        </div>
      </div>

      <div className="flex flex-col justify-between gap-2 rounded-lg bg-emerald-50/70 p-3 md:flex-row md:items-center">
        <div className="flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
            <DatabaseZap className="size-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-[11px] text-secondary">
              Real-time Space Reclaimed
            </span>
            <div className="flex items-center gap-1.5 font-mono text-[11px]">
              <span className="text-secondary line-through">
                {snapshot.originalSoFarMegabytes.toFixed(1)} MB
              </span>
              <span className="text-secondary">→</span>
              <span className="font-semibold text-foreground">
                {snapshot.compressedSoFarMegabytes.toFixed(1)} MB
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-baseline gap-1.5 self-end md:self-center">
          <span className="text-[11px] text-secondary">Saved so far</span>
          <span className="text-lg font-bold tracking-tight tabular-nums text-emerald-900">
            -{snapshot.savedMegabytes.toFixed(1)} MB
          </span>
          <span className="font-mono text-[11px] font-medium text-secondary">
            ({snapshot.savedPercent.toFixed(1)}%)
          </span>
        </div>
      </div>
    </div>
  );
}
