import { Minimize2 } from "lucide-react";
import { AnimatedButton } from "@/components/motion/animated-action";
import { EXPECTED_SAVINGS_RATIO, formatMegabytes } from "./gallery-data";

type StorageBannersProps = {
  largeImageCount: number;
  largeImagesTotalMegabytes: number;
  onSelectLargeImages: () => void;
};

// Summary of how much space compressing the large images could free.
export function StorageBanners({
  largeImageCount,
  largeImagesTotalMegabytes,
  onSelectLargeImages,
}: StorageBannersProps) {
  const reclaimableMegabytes = largeImagesTotalMegabytes * EXPECTED_SAVINGS_RATIO;

  return (
    <div className="flex w-full flex-col gap-3">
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
