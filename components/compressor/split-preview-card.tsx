"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AnimatedButton } from "@/components/motion/animated-action";
import Image from "next/image";
import { GitCompare, GripVertical, SlidersHorizontal, ZoomIn } from "lucide-react";
import { useSplitPosition } from "@/lib/use-split-position";
import { CompressorCard } from "./compressor-card";
import { sampleImage } from "./compressor-data";

type SplitPreviewCardProps = {
  quality: number;
  previewName: string;
  optimizedMegabytes: number;
  reductionPercent: number;
};

// Magnified detail box shown in the corner while the loupe is on.
function PixelLoupe() {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.16 }}
      className="pointer-events-none absolute bottom-4 right-4 z-20 size-36 overflow-hidden rounded-xl border bg-background shadow-xl sm:size-44"
    >
      <div className="absolute inset-0 overflow-hidden">
        <Image
          src={sampleImage.url}
          alt="Zoomed detail"
          width={600}
          height={600}
          unoptimized
          className="size-[300%] max-w-none -translate-x-[35%] -translate-y-[40%] object-cover"
        />
      </div>
      <div className="absolute bottom-1 right-2 rounded bg-primary px-1.5 py-0.5 font-mono text-[11px] text-primary-foreground">
        300% Zoom
      </div>
      <div className="absolute left-2 top-1 rounded border bg-background px-1 font-mono text-[11px] font-medium text-foreground">
        Pristine Edges
      </div>
    </motion.div>
  );
}

// Reuses the preview label layout with distinct original and optimized tones.
function PreviewLabel({
  title,
  detail,
  extra,
  align,
}: {
  title: string;
  detail: string;
  extra: React.ReactNode;
  align: "left" | "right";
}) {
  const isRight = align === "right";

  return (
    <div
      className={`pointer-events-none absolute top-2 z-10 flex max-w-[calc(50%-0.75rem)] flex-col gap-0.5 rounded-lg border px-2 py-1.5 shadow-sm backdrop-blur-md sm:top-4 sm:max-w-[calc(50%-1.25rem)] sm:px-3 ${
        isRight
          ? "right-2 bg-background/95 text-right text-foreground sm:right-4"
          : "left-2 border-emerald-200 bg-emerald-50/95 text-emerald-950 sm:left-4"
      }`}
    >
      <div className={`flex items-center gap-1.5 ${isRight ? "justify-end" : ""}`}>
        <span className="size-1.5 rounded-full bg-current" />
        <span className="text-[11px] font-semibold tracking-wide sm:text-[13px]">{title}</span>
      </div>
      <div className="font-mono text-[11px]">{detail}</div>
      {extra}
    </div>
  );
}

// Before/after preview of the sample photo: optimized on the left, original on the right.
export function SplitPreviewCard({
  quality,
  previewName,
  optimizedMegabytes,
  reductionPercent,
}: SplitPreviewCardProps) {
  const { splitPercent, isDragging, containerProps } = useSplitPosition();
  const [isLoupeOn, setIsLoupeOn] = useState(false);

  return (
    <CompressorCard className="gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5">
        <div className="flex items-center gap-1.5">
          <GitCompare className="size-[18px] text-foreground" />
          <span className="text-[13px] font-semibold text-foreground">
            Real-time Perceptual Split Preview
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="rounded border bg-surface-muted px-2 py-0.5 font-mono text-[11px] text-foreground">
            {sampleImage.fileName}
          </span>
          <AnimatedButton
            variant="plain"
            aria-pressed={isLoupeOn}
            onClick={() => setIsLoupeOn((isOn) => !isOn)}
            className={`flex items-center gap-1 rounded border px-2 py-1.5 text-xs font-medium transition-colors duration-200 motion-reduce:transition-none ${
              isLoupeOn
                ? "border-accent/35 bg-accent/10 ui-accent-ink"
                : "bg-surface-muted text-foreground hover:bg-surface-muted/70"
            }`}
          >
            <ZoomIn className="size-3.5" />
            <span>3x Pixel Loupe</span>
          </AnimatedButton>
        </div>
      </div>

      <div
        {...containerProps}
        aria-label="Original and optimized split position"
        className={`relative h-80 w-full touch-none select-none overflow-hidden rounded-xl border bg-surface-muted focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:h-[520px] ${
          isDragging ? "cursor-grabbing" : "cursor-col-resize"
        }`}
      >
        {/* Base layer: the original, visible on the right of the divider */}
        <Image
          src={sampleImage.url}
          alt="Original JPEG sample"
          fill
          unoptimized
          draggable={false}
          className="pointer-events-none object-cover"
        />
        <PreviewLabel
          align="right"
          title="ORIGINAL"
          detail={`${sampleImage.originalMegabytes} MB · JPEG (100%)`}
          extra={
            <div className="font-mono text-[11px] text-secondary">
              {sampleImage.dimensions}
            </div>
          }
        />

        {/* Top layer: the optimized version, revealed from the left up to the divider */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
        >
          <Image
            src={sampleImage.url}
            alt="Optimized sample"
            fill
            unoptimized
            draggable={false}
            className="object-cover"
          />
          <PreviewLabel
            align="left"
            title="OPTIMIZED"
            detail={`${optimizedMegabytes.toFixed(1)} MB · ${previewName} (${quality}%)`}
            extra={
              <div className="mt-0.5 inline-block self-start rounded bg-emerald-100 px-1 text-emerald-900 font-mono text-[11px] font-bold">
                -{reductionPercent.toFixed(1)}% smaller
              </div>
            }
          />
        </div>

        {/* Divider line and grab handle */}
        <div
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.5)]"
          style={{ left: `${splitPercent}%` }}
        >
          <div className="absolute top-1/2 flex size-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-accent/30 bg-background ui-accent-ink shadow-xl">
            <GripVertical className="size-4" />
          </div>
        </div>

        <AnimatePresence initial={false}>
          {isLoupeOn && <PixelLoupe />}
        </AnimatePresence>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 text-xs text-secondary">
        <span className="flex items-center gap-1">
          <SlidersHorizontal className="size-3.5" />
          Slide the divider horizontally to audit edge contrast and fine details
        </span>
        <span className="font-mono text-[11px]">Color Matrix: Rec. 709</span>
      </div>
    </CompressorCard>
  );
}
