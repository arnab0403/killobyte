import { AnimatedButton } from "@/components/motion/animated-action";
import type { PickedImage } from "@/lib/api/drive-picker";
import { PickedImageTile } from "./picked-image-tile";

// One compression job accepts at most this many images.
const maxImagesPerJob = 1000;

type PickedImageReviewProps = {
  images: PickedImage[];
  isBusy: boolean;
  isStarting: boolean;
  onRemove: (imageId: string) => void;
  onClear: () => void;
  onOptimize: (readyImages: PickedImage[]) => void;
};

// Counts each status, so the summary explains what the Optimize button will send.
function summarizeStatuses(images: PickedImage[]) {
  const ready = images.filter((image) => image.status === "ready");
  const alreadyOptimized = images.filter((image) => image.status === "already-optimized").length;
  return { ready, alreadyOptimized, skipped: images.length - ready.length - alreadyOptimized };
}

// Lists the picked images and starts a job with only the ones that can be optimized.
export function PickedImageReview({ images, isBusy, isStarting, onRemove, onClear, onOptimize }: PickedImageReviewProps) {
  if (images.length === 0) {
    return (
      <p className="rounded-xl border border-dashed bg-surface p-8 text-center text-sm text-secondary">
        No images picked yet. Choose images from Drive to review them here.
      </p>
    );
  }

  const { ready, alreadyOptimized, skipped } = summarizeStatuses(images);
  const isOverJobLimit = ready.length > maxImagesPerJob;

  return (
    <section aria-label="Picked images" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-background p-4 shadow-sm">
        <p className="text-sm text-foreground">
          <strong>{ready.length} ready</strong>
          {alreadyOptimized > 0 && <> · {alreadyOptimized} already optimized</>}
          {skipped > 0 && <> · {skipped} can’t be optimized</>}
          {isOverJobLimit && <span className="block text-destructive">One job takes up to {maxImagesPerJob} images. Remove some to continue.</span>}
        </p>
        <div className="flex flex-wrap gap-2">
          <AnimatedButton variant="secondary" onClick={onClear} disabled={isBusy}>Clear</AnimatedButton>
          <AnimatedButton onClick={() => onOptimize(ready)} disabled={isBusy || ready.length === 0 || isOverJobLimit}>
            {isStarting ? "Starting…" : `Optimize ${ready.length} ${ready.length === 1 ? "image" : "images"}`}
          </AnimatedButton>
        </div>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {images.map((image) => (
          <PickedImageTile key={image.id} image={image} onRemove={onRemove} isDisabled={isBusy} />
        ))}
      </ul>
    </section>
  );
}
