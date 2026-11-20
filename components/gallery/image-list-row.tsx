import Image from "next/image";
import { Check } from "lucide-react";
import { formatMegabytes, type GalleryImage } from "./gallery-data";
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

  return (
    <div
      role="checkbox"
      aria-checked={isSelected}
      aria-label={image.fileName}
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={`flex cursor-pointer select-none items-center gap-4 rounded-xl border p-2.5 transition-colors hover:bg-surface ${
        isSelected ? "border-primary bg-surface" : "bg-background"
      }`}
    >
      <div
        className={`flex size-5 shrink-0 items-center justify-center rounded-md border ${
          isSelected ? "border-primary bg-primary text-primary-foreground" : ""
        }`}
      >
        {isSelected && <Check className="size-3.5" />}
      </div>
      <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-surface-muted">
        <Image
          src={image.thumbnailUrl}
          alt={image.fileName}
          fill
          unoptimized
          draggable={false}
          className="object-cover"
        />
      </div>
      <span className="min-w-0 flex-1 truncate text-[13px] font-medium">
        {image.fileName}
      </span>
      {image.status && <ImageStatusBadge status={image.status} />}
      <span className="w-12 shrink-0 text-[12px] font-medium uppercase text-secondary">
        {image.format}
      </span>
      <span className="w-20 shrink-0 text-right text-[12px] text-secondary">
        {formatMegabytes(image.sizeMegabytes)}
      </span>
    </div>
  );
}
