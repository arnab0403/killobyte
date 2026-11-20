import { ChevronDown, SlidersHorizontal } from "lucide-react";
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
          <button
            key={id}
            type="button"
            onClick={() => onFilterChange(id)}
            className={`rounded-full px-3.5 py-1.5 text-[13px] transition-all ${
              id === activeFilter
                ? "bg-primary font-medium text-primary-foreground"
                : "border bg-background text-secondary hover:border-secondary hover:text-foreground"
            }`}
          >
            {label}
          </button>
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
