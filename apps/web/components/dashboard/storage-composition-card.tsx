"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, SlidersHorizontal } from "lucide-react";
import { DashboardCard } from "./dashboard-card";
import {
  recoverableGigabytes,
  storageCategories,
  storageQuotaGigabytes,
  toQuotaPercent,
  usedGigabytes,
  usedPercent,
  type StorageCategory,
} from "./dashboard-mock-data";

const CHART_RADIUS = 62;
const CHART_CIRCUMFERENCE = 2 * Math.PI * CHART_RADIUS;
const SEGMENT_STROKE_WIDTH = 16;
const ACTIVE_SEGMENT_STROKE_WIDTH = 20;

type DonutSegment = {
  category: StorageCategory;
  arcLength: number;
  arcStart: number;
};

// Converts each category into an arc length and start position around the donut.
function buildDonutSegments(): DonutSegment[] {
  let arcStart = 0;

  return storageCategories.map((category) => {
    const arcLength =
      (category.gigabytes / storageQuotaGigabytes) * CHART_CIRCUMFERENCE;
    const segment = { category, arcLength, arcStart };
    arcStart += arcLength;
    return segment;
  });
}

const DONUT_SEGMENTS = buildDonutSegments();

type DonutCenterProps = {
  activeCategory: StorageCategory | undefined;
};

// Text in the middle of the donut: the hovered category, or the overall usage.
function DonutCenter({ activeCategory }: DonutCenterProps) {
  const label = activeCategory?.label ?? "Allocated";
  const value = `${activeCategory?.gigabytes.toFixed(1) ?? usedGigabytes} GB`;
  const caption = activeCategory
    ? `${toQuotaPercent(activeCategory.gigabytes)}% quota`
    : `${usedPercent}% in use`;

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
      <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-secondary">
        {label}
      </span>
      <span className="text-xl font-bold leading-tight text-foreground">
        {value}
      </span>
      <span className="mt-0.5 font-mono text-[11px] font-semibold text-foreground">
        {caption}
      </span>
    </div>
  );
}

type CategoryLegendItemProps = {
  category: StorageCategory;
  onHover: (categoryId: string | null) => void;
};

// Legend tile for one category; hovering it highlights the matching donut segment.
function CategoryLegendItem({ category, onHover }: CategoryLegendItemProps) {
  const isFreeSpace = category.id === "free";

  return (
    <div
      onMouseEnter={() => onHover(category.id)}
      onMouseLeave={() => onHover(null)}
      className={`group flex min-w-0 cursor-pointer flex-col gap-0.5 rounded-lg border p-2.5 transition-colors hover:border-accent/45 hover:bg-accent/5 motion-reduce:transition-none ${
        isFreeSpace ? "bg-surface-muted sm:col-span-2" : "bg-surface"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className="size-2.5 shrink-0 rounded-[2px] border motion-safe:transition-transform motion-safe:group-hover:scale-110"
            style={{ backgroundColor: category.color }}
          />
          <span title={category.label} className="truncate text-xs font-semibold text-foreground">
            {category.label}
          </span>
        </div>
        <div className="flex shrink-0 items-baseline gap-2 tabular-nums">
          {isFreeSpace && (
            <span className="font-mono text-xs font-bold text-foreground">
              {category.gigabytes.toFixed(1)} GB
            </span>
          )}
          <span className="font-mono text-[11px] text-secondary">
            {toQuotaPercent(category.gigabytes)}%
          </span>
        </div>
      </div>
      {!isFreeSpace && (
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 pl-4 pt-0.5">
          <span className="font-mono text-xs font-bold text-foreground">
            {category.gigabytes.toFixed(1)} GB
          </span>
          <span className="font-mono text-[10px] text-secondary">
            {category.detail}
          </span>
        </div>
      )}
    </div>
  );
}

// Donut chart and legend showing how Drive storage is split between file types.
export function StorageCompositionCard() {
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const activeCategory = storageCategories.find(
    (category) => category.id === activeCategoryId,
  );

  return (
    <DashboardCard className="gap-6 lg:col-span-8">
      <div className="flex flex-col justify-between gap-2 border-b pb-4 sm:flex-row sm:items-center">
        <div className="flex flex-col">
          <h3 className="text-lg font-semibold">Storage Composition &amp; Footprint</h3>
          <span className="text-xs text-secondary">
            Visual distribution across Google Drive indexed media objects
          </span>
        </div>
        <div className="flex items-center gap-1.5 rounded-md border bg-surface-muted px-2.5 py-1">
          <span className="text-xs text-secondary">Total:</span>
          <span className="font-mono text-xs font-bold text-foreground">
            {storageQuotaGigabytes.toFixed(2)} GB Allocated
          </span>
        </div>
      </div>

      <div className="flex flex-col items-center justify-between gap-6 py-2 md:flex-row md:flex-wrap">
        <div className="relative mx-auto flex size-56 shrink-0 items-center justify-center">
          <svg className="size-full -rotate-90" viewBox="0 0 160 160">
            <circle
              cx="80"
              cy="80"
              r={CHART_RADIUS}
              fill="transparent"
              strokeWidth={SEGMENT_STROKE_WIDTH}
              style={{ stroke: "var(--surface-muted)" }}
            />
            {DONUT_SEGMENTS.map(({ category, arcLength, arcStart }) => (
              <circle
                key={category.id}
                cx="80"
                cy="80"
                r={CHART_RADIUS}
                fill="transparent"
                strokeWidth={
                  category.id === activeCategoryId
                    ? ACTIVE_SEGMENT_STROKE_WIDTH
                    : SEGMENT_STROKE_WIDTH
                }
                strokeDasharray={`${arcLength} ${CHART_CIRCUMFERENCE - arcLength}`}
                strokeDashoffset={-arcStart}
                style={{ stroke: category.color }}
                className="cursor-pointer transition-[stroke-width,opacity] duration-200 hover:opacity-85 motion-reduce:transition-none"
                onMouseEnter={() => setActiveCategoryId(category.id)}
                onMouseLeave={() => setActiveCategoryId(null)}
              />
            ))}
          </svg>
          <DonutCenter activeCategory={activeCategory} />
        </div>

        <div className="grid w-full min-w-[min(100%,18rem)] flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2">
          {storageCategories.map((category) => (
            <CategoryLegendItem
              key={category.id}
              category={category}
              onHover={setActiveCategoryId}
            />
          ))}
        </div>
      </div>

      <div className="flex flex-col justify-between gap-2 border-t pt-3 text-secondary sm:flex-row sm:items-center">
        <div className="flex items-center gap-2 text-xs">
          <SlidersHorizontal className="size-4 text-foreground" />
          <span>
            Targeting visual lossless compression saves an estimated{" "}
            <strong className="text-foreground">{recoverableGigabytes} GB</strong>{" "}
            instantly.
          </span>
        </div>
        <Link
          href="/compressor"
          className="flex items-center gap-1 text-xs font-bold text-foreground hover:underline"
        >
          Configure codec rules <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </DashboardCard>
  );
}
