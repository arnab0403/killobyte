import { LayoutGrid, List } from "lucide-react";
import { AnimatedButton } from "@/components/motion/animated-action";
import { LARGE_IMAGE_THRESHOLD_MEGABYTES } from "./gallery-data";

export type ViewMode = "grid" | "list";

type GalleryToolbarProps = {
  viewMode: ViewMode;
  visibleImageCount: number;
  selectedVisibleCount: number;
  onVisibleSelectionChange: (isSelected: boolean) => void;
  onSelectLargeImages: () => void;
  onViewModeChange: (viewMode: ViewMode) => void;
};

// Groups bulk-selection shortcuts with the thumbnail size and gallery view controls.
export function GalleryToolbar({
  viewMode,
  visibleImageCount,
  selectedVisibleCount,
  onVisibleSelectionChange,
  onSelectLargeImages,
  onViewModeChange,
}: GalleryToolbarProps) {
  const allVisibleSelected = visibleImageCount > 0 && selectedVisibleCount === visibleImageCount;
  const someVisibleSelected = selectedVisibleCount > 0 && !allVisibleSelected;

  // Shows a mixed checkbox when only some visible images are selected.
  function updateCheckboxState(checkbox: HTMLInputElement | null) {
    if (checkbox) checkbox.indeterminate = someVisibleSelected;
  }

  // Applies the checkbox's checked state to the visible images as a group.
  function handleVisibleSelectionChange(event: React.ChangeEvent<HTMLInputElement>) {
    onVisibleSelectionChange(event.currentTarget.checked);
  }

  return (
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b py-1.5 pb-3 text-[13px] text-secondary">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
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

      <div className="flex flex-wrap items-center gap-2 sm:gap-4">
        <div className="flex flex-wrap items-center gap-x-2">
          <label className="inline-flex min-h-9 items-center gap-2 font-medium text-foreground">
            <input
              type="checkbox"
              ref={updateCheckboxState}
              checked={allVisibleSelected}
              disabled={visibleImageCount === 0}
              onChange={handleVisibleSelectionChange}
              className="size-4 shrink-0 accent-accent enabled:cursor-pointer disabled:opacity-50"
            />
            Select all visible
          </label>
          <span role="status" className="whitespace-nowrap tabular-nums">
            {selectedVisibleCount} of {visibleImageCount} selected
          </span>
        </div>
        <div aria-hidden="true" className="hidden h-4 w-px bg-border sm:block" />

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
