import { ArrowDown, BadgeCheck, CheckCircle2, Cpu, PieChart, ShieldCheck } from "lucide-react";
import { CompressorCard } from "./compressor-card";
import { ProgressFill } from "@/components/motion/progress-fill";
import { batch } from "./compressor-data";

type SavingsCardProps = {
  reductionPercent: number;
  retentionPercent: number;
  forecastedMegabytes: number;
  reclaimedMegabytes: number;
};

// Before-and-after totals for the whole batch, updated as the settings change.
export function SavingsCard({
  reductionPercent,
  retentionPercent,
  forecastedMegabytes,
  reclaimedMegabytes,
}: SavingsCardProps) {
  return (
    <CompressorCard className="justify-between gap-3 border-emerald-200">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <PieChart className="size-5 text-foreground" />
            <span className="text-[12px] font-bold uppercase tracking-tight text-foreground">
              Estimated Storage Savings
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-900">
            <ArrowDown className="size-3" />
            <span>{Math.round(reductionPercent)}% Reduction</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-lg bg-emerald-50/70 p-3">
          <div className="flex flex-col border-r pr-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-secondary">
              Original Batch
            </span>
            <div className="mt-1 flex items-baseline gap-1 font-mono">
              <span className="text-[22px] font-semibold leading-7 tabular-nums text-foreground">
                {batch.originalMegabytes.toFixed(1)}
              </span>
              <span className="text-[13px] text-secondary">MB</span>
            </div>
            <span className="mt-0.5 text-[11px] text-secondary">
              {batch.assetCount} Assets
            </span>
          </div>
          <div className="flex flex-col pl-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-foreground">
              Forecasted Size
            </span>
            <div className="mt-1 flex items-baseline gap-1 font-mono">
              <span className="text-[22px] font-extrabold leading-7 tabular-nums text-emerald-900">
                {forecastedMegabytes.toFixed(1)}
              </span>
              <span className="text-[13px] text-secondary">MB</span>
            </div>
            <span className="mt-0.5 font-mono text-[11px] font-semibold text-emerald-900">
              -{reclaimedMegabytes.toFixed(1)} MB Reclaimed
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between font-mono text-[11px]">
            <span className="flex items-center gap-1 font-semibold text-foreground">
              <CheckCircle2 className="size-[15px]" />
              <span>Direct Google Drive Recovery</span>
            </span>
            <span className="font-medium text-secondary">
              {retentionPercent.toFixed(1)}% retention
            </span>
          </div>
          <ProgressFill
            label="Estimated size retained"
            value={retentionPercent}
            trackClassName="h-1.5 w-full bg-emerald-100"
            fillClassName="bg-emerald-700"
          />
        </div>
      </div>

      <div className="flex items-center justify-between border-t pt-1.5 font-mono text-[11px] text-secondary">
        <span className="flex items-center gap-1.5">
          <BadgeCheck className="size-[15px] text-foreground" />
          <span>Local WASM in-memory calculations</span>
        </span>
        <span className="font-semibold text-foreground">
          {batch.assetCount} / {batch.assetCount} Ready
        </span>
      </div>
    </CompressorCard>
  );
}

// Explains that all processing stays on the user's device.
export function PrivacyCard() {
  return (
    <CompressorCard className="justify-between gap-3">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <div className="flex size-8 items-center justify-center rounded-lg border bg-surface-muted text-foreground">
              <ShieldCheck className="size-[18px]" />
            </div>
            <div className="flex flex-col">
              <span className="text-[13px] font-semibold tracking-tight text-foreground">
                Zero-Upload Privacy Architecture
              </span>
              <span className="text-[11px] text-secondary">
                100% Client-Side Air-Gapped Sandbox
              </span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-2.5 py-1 font-mono text-[11px] font-semibold text-primary-foreground">
            <span className="size-2 rounded-full bg-white" />
            <span>Air-Gapped</span>
          </div>
        </div>
        <p className="mt-1 text-xs leading-relaxed">
          Your raw photos never touch an external server or cloud endpoint. All
          processing, analysis, and re-encoding run strictly in your device&apos;s
          browser memory via WebAssembly.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-1.5 border-t pt-0.5">
        <div className="flex items-center gap-1.5 rounded-lg border bg-surface-muted p-1.5">
          <CheckCircle2 className="size-4 shrink-0 text-foreground" />
          <span className="truncate font-mono text-[11px] font-medium text-foreground">
            Zero Server Transmission
          </span>
        </div>
        <div className="flex items-center gap-1.5 rounded-lg border bg-surface-muted p-1.5">
          <Cpu className="size-4 shrink-0 text-foreground" />
          <span className="truncate font-mono text-[11px] font-medium text-foreground">
            Device RAM Processing
          </span>
        </div>
      </div>
    </CompressorCard>
  );
}
