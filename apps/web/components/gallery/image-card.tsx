import { Check } from "lucide-react";
import { DriveThumbnail } from "./drive-thumbnail";
import { formatMegabytes, isLargeImage, type GalleryImage } from "./gallery-data";
import { ImageStatusBadge } from "./image-status-badge";

type ImageCardProps = {
  image: GalleryImage;
  isSelected: boolean;
  onToggleSelection: (imageId: string, isRangeSelect: boolean) => void;
};

// Grid tile with a thumbnail, selection checkbox, status badge, file name, and size.
export function ImageCard({ image, isSelected, onToggleSelection }: ImageCardProps) {
  // Toggles this image, treating a Shift+click as a range selection.
  function handleClick(event: React.MouseEvent) {
    onToggleSelection(image.id, event.shiftKey);
  }

  // Lets keyboard users select the image with Enter or Space.
  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    onToggleSelection(image.id, event.shiftKey);
  }

  const badgeStatus = image.status ?? (isLargeImage(image) ? "large" : undefined);

  return (
    <div
      role="checkbox"
      aria-checked={isSelected}
      aria-label={image.fileName}
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className="group flex min-w-0 cursor-pointer select-none flex-col gap-1 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent md:gap-2"
    >
      <div
        className={`relative aspect-square w-full overflow-hidden rounded-lg bg-surface-muted transition-shadow duration-200 motion-reduce:transition-none md:aspect-[4/5] md:rounded-xl ${
          isSelected ? "ring-2 ring-accent ring-offset-2" : "shadow-sm group-hover:shadow-md"
        }`}
      >
        <DriveThumbnail
          src={image.thumbnailUrl}
          alt={image.fileName}
          className="motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-[1.025]"
        />
        <div
          className={`absolute left-1 top-1 z-10 flex size-5 items-center justify-center rounded-md text-white transition-opacity motion-reduce:transition-none md:left-2.5 md:top-2.5 md:size-6 ${
            isSelected
              ? "ui-accent-selected shadow-sm"
              : "bg-black/65 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
          }`}
        >
          <Check className="size-3 md:size-4" />
        </div>
        {badgeStatus && (
          <ImageStatusBadge
            status={badgeStatus}
            className="absolute bottom-2 left-2 z-10 max-md:bottom-1 max-md:left-1 max-md:right-1 max-md:w-fit max-md:px-1 max-md:text-[10px]"
          />
        )}
      </div>
      <div className="flex flex-col px-0.5 md:flex-row md:items-center md:justify-between">
        <span className="truncate text-xs font-medium md:pr-2 md:text-sm">
          {image.fileName}
        </span>
        <span className="shrink-0 text-xs font-medium tabular-nums text-secondary">
          {formatMegabytes(image.sizeMegabytes)}
        </span>
      </div>
    </div>
  );
}
