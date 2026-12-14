import { AnimatedButton } from "@/components/motion/animated-action";

type SharedSelectionBarProps = {
  totalCount: number;
  selectedCount: number;
  isSelectingAll: boolean;
  isStarting: boolean;
  canSaveCopies: boolean;
  onSelectAll: () => void;
  onClear: () => void;
  onOptimize: () => void;
};

// Summarizes the selection and offers Select all, Clear and Optimize for the shared images.
export function SharedSelectionBar({
  totalCount,
  selectedCount,
  isSelectingAll,
  isStarting,
  canSaveCopies,
  onSelectAll,
  onClear,
  onOptimize,
}: SharedSelectionBarProps) {
  if (totalCount === 0) return null;
  const isBusy = isSelectingAll || isStarting;

  return (
    <div className="ui-panel flex flex-wrap items-center justify-between gap-3 p-4">
      <p className="text-sm text-foreground">
        <strong>{selectedCount} selected</strong>
        <span className="text-secondary"> · {totalCount} shared {totalCount === 1 ? "image" : "images"}</span>
      </p>
      <div className="flex flex-wrap gap-2">
        <AnimatedButton variant="secondary" onClick={onSelectAll} disabled={isBusy}>
          {isSelectingAll ? "Selecting…" : "Select all ready"}
        </AnimatedButton>
        <AnimatedButton variant="secondary" onClick={onClear} disabled={isBusy || selectedCount === 0}>Clear</AnimatedButton>
        <AnimatedButton onClick={onOptimize} disabled={isBusy || selectedCount === 0 || !canSaveCopies}>
          {isStarting ? "Starting…" : `Optimize ${selectedCount} ${selectedCount === 1 ? "image" : "images"}`}
        </AnimatedButton>
      </div>
    </div>
  );
}
