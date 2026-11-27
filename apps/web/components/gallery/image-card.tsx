import Image from "next/image";
import { Check } from "lucide-react";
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
      className="group flex min-w-0 cursor-pointer select-none flex-col gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
    >
      <div
        className={`relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-surface-muted transition-shadow duration-200 motion-reduce:transition-none ${
          isSelected ? "ring-2 ring-accent ring-offset-2" : "shadow-sm group-hover:shadow-md"
        }`}
      >
        <Image
          src={image.thumbnailUrl}
          alt={image.fileName}
          fill
          unoptimized
          draggable={false}
          className="object-cover motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-[1.025]"
        />
        <div
          className={`absolute left-2.5 top-2.5 z-10 flex size-6 items-center justify-center rounded-md text-white transition-opacity motion-reduce:transition-none ${
            isSelected
              ? "ui-accent-selected shadow-sm"
              : "bg-black/65 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
          }`}
        >
          <Check className="size-4" />
        </div>
        {badgeStatus && (
          <ImageStatusBadge
            status={badgeStatus}
            className="absolute bottom-2 left-2 z-10"
          />
        )}
      </div>
      <div className="flex items-center justify-between px-0.5">
        <span className="truncate pr-2 text-sm font-medium">
          {image.fileName}
        </span>
        <span className="shrink-0 text-xs font-medium tabular-nums text-secondary">
          {formatMegabytes(image.sizeMegabytes)}
        </span>
      </div>
    </div>
  );
}
