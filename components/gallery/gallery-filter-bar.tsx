import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { AnimatedButton } from "@/components/motion/animated-action";
import {
  FILTER_OPTIONS,
  SORT_OPTIONS,
  type FilterId,
  type SortOrder,
} from "./gallery-data";

type GalleryFilterBarProps = {
  activeFilter: FilterId;
  sortOrder: SortOrder;
  onFilterChange: (filterId: FilterId) => void;
  onSortChange: (sortOrder: SortOrder) => void;
};

// Format filter chips on the left; filters button and sort menu on the right.
export function GalleryFilterBar({
  activeFilter,
  sortOrder,
  onFilterChange,
  onSortChange,
}: GalleryFilterBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {FILTER_OPTIONS.map(({ id, label }) => (
          <AnimatedButton
            variant="plain"
            aria-pressed={id === activeFilter}
            key={id}
            type="button"
            onClick={() => onFilterChange(id)}
            className={`min-h-9 rounded-full border px-3.5 py-1.5 text-sm transition-colors duration-200 motion-reduce:transition-none ${
              id === activeFilter
                ? "border-accent/25 bg-accent/10 font-semibold ui-accent-ink"
                : "bg-background text-secondary hover:border-accent/30 hover:text-foreground"
            }`}
          >
            {label}
          </AnimatedButton>
        ))}
      </div>

      <div className="flex items-center gap-4 text-[13px] font-medium text-secondary">
        <button
          type="button"
          className="flex items-center gap-1.5 transition-colors hover:text-foreground"
        >
          <SlidersHorizontal className="size-[17px]" />
          <span>Filters</span>
        </button>
        <label className="relative flex items-center transition-colors hover:text-foreground">
          <select
            value={sortOrder}
            onChange={(event) => onSortChange(event.target.value as SortOrder)}
            aria-label="Sort images"
            className="cursor-pointer appearance-none border-0 bg-transparent py-0.5 pr-5 text-[13px] font-medium"
          >
            {SORT_OPTIONS.map(({ id, label }) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-0 size-3.5" />
        </label>
      </div>
    </div>
  );
}
