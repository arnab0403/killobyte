import { BadgeCheck, Check, PieChart } from "lucide-react";
import { completedJob } from "./activity-data";

const RING_RADIUS = 26;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

// Card base shared by both stat cards.
function StatCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col justify-between gap-3 rounded-xl border bg-surface p-3 shadow-sm transition-colors hover:border-border-strong">
      {children}
    </div>
  );
}

// Completion ring and counts for how many files were processed.
function ImagesProcessedCard() {
  return (
    <StatCard>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-medium text-foreground">Images Processed</span>
          <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-semibold text-foreground">
            100%
          </span>
        </div>
        <BadgeCheck className="size-[18px] text-foreground" />
      </div>

      <div className="flex items-center justify-between gap-3 py-1">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-baseline gap-1">
            <span className="text-[32px] font-semibold leading-10 tracking-tight text-foreground">
              {completedJob.fileCount}
            </span>
            <span className="text-[15px] font-medium text-secondary">
              / {completedJob.fileCount}
            </span>
          </div>
          <span className="text-[11px] text-secondary">Files Optimized in WASM</span>
        </div>

        <div className="relative flex shrink-0 items-center justify-center">
          <svg className="size-16 -rotate-90" viewBox="0 0 64 64">
            <circle
              cx="32"
              cy="32"
              r={RING_RADIUS}
              fill="transparent"
              strokeWidth="4.5"
              style={{ stroke: "var(--surface-muted)" }}
            />
            <circle
              cx="32"
              cy="32"
              r={RING_RADIUS}
              fill="transparent"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={0}
              style={{ stroke: "var(--primary)" }}
            />
          </svg>
          <Check className="absolute size-[18px] text-foreground" strokeWidth={3} />
        </div>
      </div>

      <div className="flex items-center gap-1.5 text-[11px] text-foreground">
        <span className="size-1.5 rounded-full bg-primary" />
        <span>100% batch completion · 0 faults</span>
      </div>
    </StatCard>
  );
}

// Before-and-after size of the whole batch.
function SizeComparisonCard() {
  return (
    <StatCard>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-foreground">
          Original vs Compressed
        </span>
        <PieChart className="size-[18px] text-secondary" />
      </div>
      <div className="flex items-baseline gap-0.5">
        <span className="text-[32px] font-semibold leading-10 text-foreground">
          {completedJob.compressedMegabytes}
        </span>
        <span className="text-[13px] text-secondary">MB</span>
        <span className="ml-1 text-xs text-secondary line-through">
          {completedJob.originalMegabytes.toFixed(1)} MB
        </span>
      </div>
      <div className="text-[11px] text-secondary">Avro/WebP + MozJPEG Engine</div>
    </StatCard>
  );
}

// Two summary cards: files processed and total size before versus after.
export function JobStatCards() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <ImagesProcessedCard />
      <SizeComparisonCard />
    </div>
  );
}
