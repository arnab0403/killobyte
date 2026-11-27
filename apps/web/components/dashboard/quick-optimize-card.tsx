"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, EllipsisVertical, Minimize2, RefreshCw, Zap } from "lucide-react";
import { AnimatedButton } from "@/components/motion/animated-action";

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
    <div className="relative flex flex-col justify-between gap-6 overflow-hidden rounded-2xl border border-tertiary bg-neutral bg-[radial-gradient(ellipse_at_100%_0%,color-mix(in_srgb,var(--accent)_38%,transparent),transparent_72%)] p-6 text-white shadow-sm lg:col-span-4">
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
        <p className="text-sm leading-relaxed text-white/75">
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
          <AnimatedButton
            variant="plain"
            aria-busy={buttonState === "opening"}
            onClick={handleCompressClick}
            className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-background px-3 py-2 text-center text-sm font-bold text-primary shadow-sm transition-colors hover:bg-accent/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none"
          >
            <CompressButtonLabel state={buttonState} />
          </AnimatedButton>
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
        <RefreshCw className="size-[18px] shrink-0 motion-safe:animate-spin" />
        <span>Opening Optimizer…</span>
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
