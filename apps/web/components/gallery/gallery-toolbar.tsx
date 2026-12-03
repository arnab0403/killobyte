import { LayoutGrid, List, Square } from "lucide-react";
import { AnimatedButton } from "@/components/motion/animated-action";
import {
  LARGE_IMAGE_THRESHOLD_MEGABYTES,
  MAX_THUMBNAIL_SIZE_PIXELS,
  MIN_THUMBNAIL_SIZE_PIXELS,
} from "./gallery-data";

export type ViewMode = "grid" | "list";

type GalleryToolbarProps = {
  viewMode: ViewMode;
  thumbnailSizePixels: number;
  hasVisibleImages: boolean;
  onSelectVisibleImages: () => void;
  onSelectLargeImages: () => void;
  onViewModeChange: (viewMode: ViewMode) => void;
  onThumbnailSizeChange: (sizePixels: number) => void;
};

// Groups bulk-selection shortcuts with the thumbnail size and gallery view controls.
export function GalleryToolbar({
  viewMode,
  thumbnailSizePixels,
  hasVisibleImages,
  onSelectVisibleImages,
  onSelectLargeImages,
  onViewModeChange,
  onThumbnailSizeChange,
}: GalleryToolbarProps) {
  return (
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b py-1.5 pb-3 text-[13px] text-secondary">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <button
          type="button"
          onClick={onSelectVisibleImages}
          disabled={!hasVisibleImages}
          className="font-medium text-foreground underline transition-opacity enabled:hover:opacity-80 disabled:opacity-40"
        >
          Select all visible
        </button>
        <button
          type="button"
          onClick={onSelectLargeImages}
          className="font-medium text-foreground underline transition-opacity hover:opacity-80"
        >
          Select all &gt; {LARGE_IMAGE_THRESHOLD_MEGABYTES} MB
        </button>
        <span aria-hidden="true" className="hidden text-[var(--border-strong)] sm:inline">·</span>
        <span className="hidden text-[12px] sm:inline">
          Tip: hold Shift to select a range
        </span>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        {viewMode === "grid" && (
          <div className="flex items-center gap-1.5">
            <Square className="size-[15px]" />
            <input
              type="range"
              aria-label="Thumbnail size"
              min={MIN_THUMBNAIL_SIZE_PIXELS}
              max={MAX_THUMBNAIL_SIZE_PIXELS}
              value={thumbnailSizePixels}
              onChange={(event) => onThumbnailSizeChange(Number(event.target.value))}
              className="h-1 w-16 cursor-pointer border-0 bg-transparent p-0 accent-accent"
            />
            <Square className="size-[19px]" />
          </div>
        )}
        {viewMode === "grid" && <div className="h-4 w-px bg-border" />}

        <div className="flex items-center rounded-lg bg-surface-muted p-0.5">
          <ViewModeButton
            label="Grid view"
            isActive={viewMode === "grid"}
            onClick={() => onViewModeChange("grid")}
          >
            <LayoutGrid className="size-[18px]" />
          </ViewModeButton>
          <ViewModeButton
            label="List view"
            isActive={viewMode === "list"}
            onClick={() => onViewModeChange("list")}
          >
            <List className="size-[18px]" />
          </ViewModeButton>
        </div>
      </div>
    </div>
  );
}

type ViewModeButtonProps = {
  label: string;
  isActive: boolean;
  onClick: () => void;
  children: React.ReactNode;
};

// One half of the grid/list segmented toggle.
function ViewModeButton({ label, isActive, onClick, children }: ViewModeButtonProps) {
  return (
    <AnimatedButton
      variant="icon"
      aria-label={label}
      aria-pressed={isActive}
      onClick={onClick}
      className={`min-h-9 w-9 rounded-md transition-colors duration-200 motion-reduce:transition-none ${
        isActive
          ? "bg-background ui-accent-ink shadow-sm"
          : "hover:text-foreground"
      }`}
    >
      {children}
    </AnimatedButton>
  );
}
