"use client";

import { useState } from "react";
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
  return (
    <div className="pointer-events-none absolute bottom-4 right-4 z-20 size-44 overflow-hidden rounded-xl border bg-background shadow-xl">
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
    </div>
  );
}

// Dark info chip pinned to a corner of the preview.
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
      className={`pointer-events-none absolute top-4 z-10 flex flex-col gap-0.5 rounded-lg border border-white/10 bg-neutral/90 px-3 py-1.5 text-white shadow-sm backdrop-blur-md ${
        isRight ? "right-4 text-right" : "left-4"
      }`}
    >
      <div className={`flex items-center gap-1.5 ${isRight ? "justify-end" : ""}`}>
        <span className="size-2 rounded-full bg-white" />
        <span className="text-[13px] font-semibold tracking-wide">{title}</span>
      </div>
      <div className="font-mono text-[11px] text-white/80">{detail}</div>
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
          <button
            type="button"
            aria-pressed={isLoupeOn}
            onClick={() => setIsLoupeOn((isOn) => !isOn)}
            className={`flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium transition-colors ${
              isLoupeOn
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-surface-muted text-foreground hover:bg-surface-muted/70"
            }`}
          >
            <ZoomIn className="size-3.5" />
            <span>3x Pixel Loupe</span>
          </button>
        </div>
      </div>

      <div
        {...containerProps}
        aria-label="Original and optimized split position"
        className={`relative h-[520px] w-full touch-none select-none overflow-hidden rounded-xl border bg-surface-muted ${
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
            <div className="font-mono text-[11px] text-white/60">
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
              <div className="mt-0.5 inline-block self-start rounded bg-white/20 px-1 font-mono text-[11px] font-bold">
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
          <div className="absolute top-1/2 flex size-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-primary text-primary-foreground shadow-xl">
            <GripVertical className="size-4" />
          </div>
        </div>

        {isLoupeOn && <PixelLoupe />}
      </div>

      <div className="flex items-center justify-between pt-1.5 text-xs text-secondary">
        <span className="flex items-center gap-1">
          <SlidersHorizontal className="size-3.5" />
          Slide the divider horizontally to audit edge contrast and fine details
        </span>
        <span className="font-mono text-[11px]">Color Matrix: Rec. 709</span>
      </div>
    </CompressorCard>
  );
}
