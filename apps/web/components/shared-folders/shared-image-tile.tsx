import { Check } from "lucide-react";
import { DriveThumbnail } from "@/components/gallery/drive-thumbnail";
import { sharedThumbnailUrl, type SharedImage, type SharedImageStatus } from "@/lib/api/shared-folders";

// Badges for images that cannot be selected; ready images need no badge, matching the gallery.
const STATUS_BADGES: Record<Exclude<SharedImageStatus, "ready">, { label: string; tone: string }> = {
  "already-optimized": { label: "Already optimized", tone: "border-accent/20 bg-[#efedff] ui-accent-ink" },
  "too-large": { label: "Over 50 MB", tone: "border-amber-200 bg-amber-50 text-amber-950" },
};

// Shows sizes the way the gallery does, so both pages read the same.
function formatMegabytes(bytes: number | null) {
  return bytes === null ? "" : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

type SharedImageTileProps = {
  image: SharedImage;
  isSelected: boolean;
  onToggle: (image: SharedImage) => void;
};

// One shared image with its preview, folder, size and selection state; only ready images can be selected.
export function SharedImageTile({ image, isSelected, onToggle }: SharedImageTileProps) {
  const isSelectable = image.status === "ready";
  const badge = image.status === "ready" ? null : STATUS_BADGES[image.status];

  // Lets keyboard users select the image with Enter or Space.
  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    if (isSelectable) onToggle(image);
  }

  return (
    <li
      role="checkbox"
      aria-checked={isSelected}
      aria-disabled={!isSelectable}
      aria-label={image.name}
      tabIndex={isSelectable ? 0 : -1}
      onClick={() => isSelectable && onToggle(image)}
      onKeyDown={handleKeyDown}
      className={`group flex min-w-0 select-none flex-col gap-1 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent ${
        isSelectable ? "cursor-pointer" : "cursor-not-allowed opacity-70"
      }`}
    >
      <div
        className={`relative aspect-square w-full overflow-hidden rounded-lg bg-surface-muted transition-shadow duration-200 motion-reduce:transition-none ${
          isSelected ? "ring-2 ring-accent ring-offset-2" : "shadow-sm group-hover:shadow-md"
        }`}
      >
        <DriveThumbnail src={sharedThumbnailUrl(image.id)} alt={image.name} />
        {isSelectable && (
          <span
            className={`absolute left-2 top-2 z-10 flex size-6 items-center justify-center rounded-md text-white transition-opacity motion-reduce:transition-none ${
              isSelected ? "ui-accent-selected shadow-sm" : "bg-black/65 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
            }`}
          >
            <Check aria-hidden="true" className="size-4" />
          </span>
        )}
        {badge && (
          <span className={`absolute bottom-2 left-2 z-10 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${badge.tone}`}>
            {badge.label}
          </span>
        )}
      </div>
      <span className="truncate px-0.5 text-xs font-medium text-foreground" title={image.name}>{image.name}</span>
      <span className="flex justify-between gap-2 px-0.5 text-xs text-secondary">
        <span className="truncate" title={image.folderName}>{image.folderName}</span>
        <span className="shrink-0 tabular-nums">{formatMegabytes(image.size)}</span>
      </span>
    </li>
  );
}
