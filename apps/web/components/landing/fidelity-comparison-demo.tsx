"use client";

import Image from "next/image";
import { GitCompare, GripVertical } from "lucide-react";
import { useSplitPosition } from "@/lib/use-split-position";
import { CodeChip } from "./landing-card";

const DEMO_IMAGE_URL =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuAbA4ck8ms3dAT27ntcIUusINa3S7nkJRkp23Egox13RDnHyC17lDWyHaF005iXXxKKLBpLlGzyxOuxICkOXB4so7MWG2ttLe_kTEIfn0diXfhcrwCQevbPy7lVR0gcjwN1kuD522kuteJBkyWqWaqGmhQUibuz0VhhQ8Sjz2sbxAtw1KvdeVFnbH2oGXjMKpeTjf3RuN1eIrZqODuStj9FftTyenNrUBOU2f4ujkZvZm_GyvS_JYC9";

const ORIGINAL_SIZE_MB = 15.2;

// Derives the simulated telemetry numbers for a given divider position (0-100).
function getTelemetry(splitPercent: number) {
  const similarity = (99.8 + (splitPercent / 100) * 0.12).toFixed(2);
  const compressedSizeMb = Number((1.9 + (100 - splitPercent) * 0.006).toFixed(1));
  const reclaimedPercent = ((1 - compressedSizeMb / ORIGINAL_SIZE_MB) * 100).toFixed(1);
  const computeTimeMs = Math.round(210 + splitPercent * 0.6);

  return { similarity, compressedSizeMb, reclaimedPercent, computeTimeMs };
}

// Interactive before/after slider that compares the original photo with the Killobyte output.
export function FidelityComparisonDemo() {
  const { splitPercent, isDragging, containerProps } = useSplitPosition();
  const telemetry = getTelemetry(splitPercent);

  return (
    <div className="mx-auto w-full max-w-5xl rounded-2xl border border-accent/15 bg-background p-3 text-left shadow-[0_16px_45px_rgba(31,24,72,0.09)] md:p-5">
      <div className="flex flex-col items-start justify-between gap-2 pb-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/10">
            <GitCompare className="size-5 ui-accent-ink" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-[15px] font-medium text-foreground">
                Perceptual Fidelity Demo
              </span>
              <CodeChip>Live WASM Preview</CodeChip>
            </div>
            <p className="text-xs">
              Drag the divider to compare uncompressed source against native
              Killobyte output.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px] text-secondary">
          <span>Similarity:</span>
          <span className="inline-flex items-center gap-1 rounded-full border bg-surface-muted px-2 py-0.5 font-semibold text-foreground">
            <span className="size-1.5 rounded-full bg-emerald-600" />
            {telemetry.similarity}% SSIM
          </span>
        </div>
      </div>

      <div
        {...containerProps}
        aria-label="Image comparison split position"
        className={`relative h-80 w-full touch-none select-none overflow-hidden rounded-lg bg-surface-muted ring-1 ring-black/5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:h-[460px] ${
          isDragging ? "cursor-grabbing" : "cursor-ew-resize"
        }`}
      >
        {/* Base layer: optimized output */}
        <Image
          src={DEMO_IMAGE_URL}
          alt="Optimized WebP preview"
          fill
          unoptimized
          draggable={false}
          className="pointer-events-none object-cover"
        />
        <div className="pointer-events-none absolute right-2 top-2 z-10 flex flex-col rounded-lg border border-emerald-200 bg-emerald-50/95 px-2 py-1.5 text-right text-emerald-950 shadow-md backdrop-blur-md sm:right-4 sm:top-4 sm:px-3">
          <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-800">
            Optimized WebP
          </span>
          <span className="text-lg font-semibold text-emerald-950">
            {telemetry.compressedSizeMb} MB
          </span>
          <span className="text-[11px] font-semibold text-emerald-800">
            -{telemetry.reclaimedPercent}% Reclaimed
          </span>
        </div>

        {/* Top layer: original source, revealed from the left up to the divider */}
        <div
          className="pointer-events-none absolute inset-0 z-20"
          style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
        >
          <Image
            src={DEMO_IMAGE_URL}
            alt="Source uncompressed preview"
            fill
            unoptimized
            draggable={false}
            className="object-cover"
          />
          <div className="absolute left-2 top-2 z-30 flex flex-col rounded-lg border bg-background/95 px-2 py-1.5 shadow-md backdrop-blur-md sm:left-4 sm:top-4 sm:px-3">
            <span className="font-mono text-[10px] uppercase tracking-wider text-secondary">
              Original
            </span>
            <span className="text-lg font-semibold text-foreground">
              {ORIGINAL_SIZE_MB} MB
            </span>
            <span className="text-[11px] text-secondary">
              Uncompressed 48MP Raw
            </span>
          </div>
        </div>

        {/* Divider line and grab handle */}
        <div
          className="pointer-events-none absolute inset-y-0 z-30 flex w-0.5 -translate-x-1/2 items-center justify-center bg-background shadow-[0_0_12px_rgba(0,0,0,0.4)]"
          style={{ left: `${splitPercent}%` }}
        >
          <div
            className={`flex size-10 shrink-0 items-center justify-center rounded-full border border-accent/30 bg-background ui-accent-ink shadow-xl transition-transform motion-reduce:transition-none ${
              isDragging ? "motion-safe:scale-105" : ""
            }`}
          >
            <GripVertical className="size-5" />
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 border-t pt-4 font-mono text-[11px] text-secondary md:grid-cols-4">
        <TelemetryStat label="Compression Algorithm" value="MozJPEG / WebP WASM" />
        <TelemetryStat label="EXIF Metadata" value="100% Preserved" />
        <TelemetryStat
          label="Local Compute Time"
          value={`${telemetry.computeTimeMs}ms in Browser`}
        />
        <TelemetryStat
          label="Network Upload Overhead"
          value="0 Bytes (Zero-Knowledge)"
        />
      </div>
    </div>
  );
}

type TelemetryStatProps = {
  label: string;
  value: string;
};

// One labelled metric tile below the comparison slider.
function TelemetryStat({ label, value }: TelemetryStatProps) {
  return (
    <div className="min-w-0 rounded-lg bg-surface p-2.5">
      <span className="block">{label}</span>
      <span className="font-sans text-[13px] font-semibold text-foreground">
        {value}
      </span>
    </div>
  );
}
