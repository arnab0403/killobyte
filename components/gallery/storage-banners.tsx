import { Info, Minimize2, X } from "lucide-react";
import { AnimatedButton } from "@/components/motion/animated-action";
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
        <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/75 p-3 text-amber-950 sm:flex-nowrap sm:gap-4">
          <div className="flex w-full min-w-0 items-start gap-2 sm:w-auto sm:items-center sm:gap-3">
            <Info className="size-5 shrink-0 text-amber-800" />
            <span className="text-sm font-medium leading-5">
              {driveStorage.usedPercent}% of your Drive is used. Compressing
              your large images is the quickest way to free space.
            </span>
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <AnimatedButton
              variant="secondary"
              onClick={onSelectLargeImages}
              className="border-amber-200 px-2 py-1.5 text-center text-xs text-amber-950 sm:px-3"
            >
              Select large images
            </AnimatedButton>
            <AnimatedButton
              variant="icon"
              aria-label="Dismiss"
              onClick={onDismissWarning}
              className="min-h-8 w-8 text-amber-900"
            >
              <X className="size-4" />
            </AnimatedButton>
          </div>
        </div>
      )}

      {largeImageCount > 0 && (
        <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border bg-background p-3.5 shadow-sm sm:flex-nowrap sm:gap-4">
          <div className="flex w-full min-w-0 items-center sm:w-auto">
            <div className="mr-3 flex size-8 shrink-0 items-center justify-center rounded-lg border bg-surface-muted text-foreground">
              <Minimize2 className="size-[18px]" />
            </div>
            <div className="text-sm leading-5">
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
          <AnimatedButton
            variant="secondary"
            onClick={onSelectLargeImages}
            className="ml-auto shrink-0 px-3 text-xs"
          >
            Select them
          </AnimatedButton>
        </div>
      )}
    </div>
  );
}
