import Image from "next/image";
import { Check } from "lucide-react";
import { formatMegabytes, type GalleryImage } from "./gallery-data";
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

  return (
    <div
      role="checkbox"
      aria-checked={isSelected}
      aria-label={image.fileName}
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className="group flex cursor-pointer select-none flex-col gap-2"
    >
      <div
        className={`relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-surface-muted transition-transform duration-200 ${
          isSelected ? "ring-[3px] ring-primary" : ""
        }`}
      >
        <Image
          src={image.thumbnailUrl}
          alt={image.fileName}
          fill
          unoptimized
          draggable={false}
          className="object-cover"
        />
        <div
          className={`absolute left-2.5 top-2.5 z-10 flex size-6 items-center justify-center rounded-md text-white transition-opacity ${
            isSelected
              ? "bg-primary shadow-sm"
              : "bg-black/40 opacity-0 group-hover:opacity-100"
          }`}
        >
          <Check className="size-4" />
        </div>
        {image.status && (
          <ImageStatusBadge
            status={image.status}
            className="absolute bottom-2 left-2 z-10"
          />
        )}
      </div>
      <div className="flex items-center justify-between px-0.5">
        <span className="truncate pr-2 text-[13px] font-medium">
          {image.fileName}
        </span>
        <span className="shrink-0 text-[12px] font-normal text-secondary">
          {formatMegabytes(image.sizeMegabytes)}
        </span>
      </div>
    </div>
  );
}
