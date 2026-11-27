import Image from "next/image";
import { Check } from "lucide-react";
import { formatMegabytes, isLargeImage, type GalleryImage } from "./gallery-data";
import { ImageStatusBadge } from "./image-status-badge";

type ImageListRowProps = {
  image: GalleryImage;
  isSelected: boolean;
  onToggleSelection: (imageId: string, isRangeSelect: boolean) => void;
};

// List-view row with a small thumbnail, file details, status badge, and size.
export function ImageListRow({ image, isSelected, onToggleSelection }: ImageListRowProps) {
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
      className={`flex cursor-pointer select-none items-center gap-2 rounded-xl border p-2 transition-colors duration-200 hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none sm:gap-4 sm:p-2.5 ${
        isSelected ? "border-accent/45 bg-accent/5" : "bg-background"
      }`}
    >
      <div
        className={`flex size-5 shrink-0 items-center justify-center rounded-md border ${
          isSelected ? "border-transparent ui-accent-selected text-primary-foreground" : ""
        }`}
      >
        {isSelected && <Check className="size-3.5" />}
      </div>
      <div className="relative size-9 shrink-0 sm:size-12 overflow-hidden rounded-lg bg-surface-muted">
        <Image
          src={image.thumbnailUrl}
          alt={image.fileName}
          fill
          unoptimized
          draggable={false}
          className="object-cover"
        />
      </div>
      <span className="min-w-0 flex-1 truncate text-sm font-medium">
        {image.fileName}
      </span>
      {badgeStatus && <ImageStatusBadge status={badgeStatus} className="max-w-20 shrink-0 sm:max-w-none" />}
      <span className="w-8 shrink-0 text-[11px] sm:w-12 sm:text-xs font-medium uppercase text-secondary">
        {image.format}
      </span>
      <span className="shrink-0 text-right text-[11px] tabular-nums sm:w-20 sm:text-xs text-secondary">
        {formatMegabytes(image.sizeMegabytes)}
      </span>
    </div>
  );
}
