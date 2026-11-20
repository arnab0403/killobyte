import { Info, Minimize2, X } from "lucide-react";
import {
  EXPECTED_SAVINGS_RATIO,
  driveStorage,
  formatMegabytes,
} from "./gallery-data";

type StorageBannersProps = {
  largeImageCount: number;
  largeImagesTotalMegabytes: number;
  isWarningVisible: boolean;
  onDismissWarning: () => void;
  onSelectLargeImages: () => void;
};

// Warning about nearly full storage plus a summary of how much the large images could free.
export function StorageBanners({
  largeImageCount,
  largeImagesTotalMegabytes,
  isWarningVisible,
  onDismissWarning,
  onSelectLargeImages,
}: StorageBannersProps) {
  const reclaimableMegabytes = largeImagesTotalMegabytes * EXPECTED_SAVINGS_RATIO;

  return (
    <div className="flex w-full flex-col gap-3">
      {isWarningVisible && (
        <div className="flex w-full items-center justify-between gap-4 rounded-xl border bg-surface-muted p-3.5 text-foreground">
          <div className="flex min-w-0 items-center gap-3">
            <Info className="size-5 shrink-0 text-tertiary" />
            <span className="truncate text-[14px] font-medium">
              {driveStorage.usedPercent}% of your Drive is used. Compressing
              your large images is the quickest way to free space.
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onSelectLargeImages}
              className="rounded-lg bg-primary px-3.5 py-1.5 text-[12px] font-semibold text-primary-foreground transition-colors hover:bg-tertiary"
            >
              Select large images
            </button>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={onDismissWarning}
              className="ml-1 inline-flex items-center justify-center p-1 text-secondary transition-colors hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}

      {largeImageCount > 0 && (
        <div className="flex w-full items-center justify-between gap-4 rounded-xl border bg-background p-3.5 shadow-sm">
          <div className="flex min-w-0 items-center">
            <div className="mr-3 flex size-8 shrink-0 items-center justify-center rounded-lg border bg-surface-muted text-foreground">
              <Minimize2 className="size-[18px]" />
            </div>
            <div className="truncate text-[14px]">
              <span className="font-bold text-foreground">
                {largeImageCount} large {largeImageCount === 1 ? "image" : "images"}
              </span>
              <span className="text-secondary">
                {" "}
                {largeImageCount === 1 ? "is" : "are"} taking{" "}
                {formatMegabytes(largeImagesTotalMegabytes)}. Compress them to
                free ~{Math.round(reclaimableMegabytes)} MB.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onSelectLargeImages}
            className="shrink-0 rounded-lg border px-3.5 py-1.5 text-[12px] font-semibold text-foreground transition-colors hover:bg-surface"
          >
            Select them
          </button>
        </div>
      )}
    </div>
  );
}
