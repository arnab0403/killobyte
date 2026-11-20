"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, EllipsisVertical, Minimize2, RefreshCw, Zap } from "lucide-react";

type CompressButtonState = "idle" | "opening";

// Dark call-to-action card that starts a one-click batch compression of bloated screenshots.
export function QuickOptimizeCard() {
  const router = useRouter();
  const [buttonState, setButtonState] = useState<CompressButtonState>("idle");

  // Opens the real Express-backed optimization job instead of playing the former demo sequence.
  function handleCompressClick() {
    if (buttonState !== "idle") return;
    setButtonState("opening");
    router.push("/drive-job");
  }

  return (
    <div className="relative flex flex-col justify-between gap-6 overflow-hidden rounded-2xl border border-tertiary bg-neutral p-6 text-white shadow-sm lg:col-span-4">
      <div className="relative z-10 flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <div className="rounded-full border border-white/10 bg-white/10 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-white">
            Priority Automation
          </div>
          <Zap className="size-[22px]" />
        </div>
        <h2 className="pt-1 text-2xl font-semibold tracking-tight text-white">
          One-Click Quick Optimize
        </h2>
        <p className="text-xs leading-relaxed text-white/70">
          <strong className="font-semibold text-white">
            1,420 duplicate &amp; bloated screenshots
          </strong>{" "}
          identified across Desktop &amp; Cloud Sync folders ready for immediate
          batch shrink.
        </p>
      </div>

      <div className="relative z-10 flex flex-col gap-3">
        <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 p-3">
          <div className="flex items-center gap-2">
            <BadgeCheck className="size-[18px]" />
            <span className="text-xs text-white/90">Estimated savings:</span>
          </div>
          <span className="font-mono text-xs font-bold">~2.74 GB (-86%)</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCompressClick}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-background px-4 py-2.5 text-xs font-bold text-primary shadow-sm transition-all hover:bg-surface-muted active:scale-[0.98]"
          >
            <CompressButtonLabel state={buttonState} />
          </button>
          <button
            type="button"
            aria-label="Quick settings"
            className="rounded-lg border border-white/10 bg-white/10 p-2 text-white transition-colors hover:bg-white/20"
          >
            <EllipsisVertical className="size-[18px]" />
          </button>
        </div>
      </div>
    </div>
  );
}

// Icon and text shown inside the compress button for its current state.
function CompressButtonLabel({ state }: { state: CompressButtonState }) {
  if (state === "opening") {
    return (
      <>
        <RefreshCw className="size-[18px] animate-spin" />
        <span>Opening Drive Optimizer...</span>
      </>
    );
  }

  return (
    <>
      <Minimize2 className="size-[18px]" />
      <span>Review &amp; Compress</span>
    </>
  );
}
