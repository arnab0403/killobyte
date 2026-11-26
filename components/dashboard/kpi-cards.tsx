import { Images } from "lucide-react";
import { ProgressFill } from "@/components/motion/progress-fill";
import { DashboardCard, MonoLabel } from "./dashboard-card";
import {
  recoverableGigabytes,
  storageQuotaGigabytes,
  usedGigabytes,
  usedPercent,
} from "./dashboard-mock-data";

// Card with the total number of indexed media files and a weekly growth sparkline.
export function IndexedMediaCard() {
  return (
    <DashboardCard className="group md:col-span-1">
      <div className="flex items-start justify-between">
        <div className="flex flex-col">
          <MonoLabel>Indexed Media</MonoLabel>
          <span className="text-xs text-secondary">
            Photos, raw scans &amp; mockups
          </span>
        </div>
        <div className="flex size-9 items-center justify-center rounded-lg bg-accent/10 ui-accent-ink">
          <Images className="size-5" />
        </div>
      </div>

      <div className="flex items-baseline gap-3 pt-1">
        <span className="text-4xl font-semibold tracking-tight tabular-nums">14,820</span>
        <span className="font-mono text-xs text-secondary">total files</span>
      </div>

      <div className="flex items-center justify-between border-t pt-2">
        <svg
          className="h-5 w-24 overflow-visible text-accent"
          fill="none"
          viewBox="0 0 100 24"
        >
          <path
            d="M0 18 Q 20 22, 35 12 T 70 8 T 100 4"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="2"
          />
          <path
            d="M0 18 Q 20 22, 35 12 T 70 8 T 100 4 L 100 24 L 0 24 Z"
            fill="currentColor"
            fillOpacity="0.06"
          />
        </svg>
        <span className="font-mono text-[11px] text-secondary">
          +310 added this week
        </span>
      </div>
    </DashboardCard>
  );
}

type OverviewStatProps = {
  label: string;
  value: React.ReactNode;
  caption: string;
  className?: string;
};

// One labelled figure inside the storage overview card.
function OverviewStat({ label, value, caption, className }: OverviewStatProps) {
  return (
    <div className={`flex flex-col ${className ?? ""}`}>
      <span className="text-xs font-medium text-secondary">{label}</span>
      <span className="text-2xl font-semibold tabular-nums text-foreground">{value}</span>
      <span className="mt-0.5 font-mono text-[11px] text-secondary">
        {caption}
      </span>
    </div>
  );
}

// Card summarizing quota usage, reclaimable space, and audit readiness.
export function StorageOverviewCard() {
  const remainingGigabytes = (storageQuotaGigabytes - usedGigabytes).toFixed(1);

  return (
    <DashboardCard className="gap-4 md:col-span-2">
      <div className="flex items-start justify-between">
        <div className="flex flex-col">
          <MonoLabel>Drive Storage Overview</MonoLabel>
          <span className="text-xs text-secondary">
            Quota allocation &amp; immediate recoverable potential
          </span>
        </div>
        <span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900">
          Critical Quota
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 pt-1 sm:grid-cols-3">
        <OverviewStat
          label="Current Usage"
          value={
            <>
              {usedGigabytes}{" "}
              <span className="font-mono text-sm font-normal text-secondary">
                / {storageQuotaGigabytes} GB
              </span>
            </>
          }
          caption={`${remainingGigabytes} GB remaining`}
        />
        <OverviewStat
          label="Potential Reclaim"
          value={<span className="ui-accent-ink">~{recoverableGigabytes} GB</span>}
          caption="-68% avg size reduction"
        />
        <OverviewStat
          className="col-span-2 sm:col-span-1"
          label="Audit Status"
          value={
            <span className="flex items-center gap-1.5 pt-1 text-base">
              <span className="size-2 rounded-full bg-emerald-600" />
              Ready for pass
            </span>
          }
          caption="SSIM > 0.985 lossless"
        />
      </div>

      <div className="flex w-full items-center gap-3 border-t pt-2">
        <ProgressFill
          label="Drive quota in use"
          value={usedPercent}
          trackClassName="h-2 flex-1 bg-amber-100"
          fillClassName="bg-amber-600"
        />
        <span className="font-mono text-xs font-bold text-foreground">
          {usedPercent}%
        </span>
      </div>
    </DashboardCard>
  );
}
