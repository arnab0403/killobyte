import { X } from "lucide-react";
import { DriveThumbnail } from "@/components/gallery/drive-thumbnail";
import type { PickedImage, PickedImageStatus } from "@/lib/api/drive-picker";

const STATUS_TREATMENTS: Record<PickedImageStatus, { label: string; tone: string }> = {
  ready: { label: "Ready", tone: "border-emerald-200 bg-emerald-50 text-emerald-900" },
  "already-optimized": { label: "Already optimized", tone: "border-accent/20 bg-[#efedff] ui-accent-ink" },
  "compressed-copy": { label: "Killobyte copy", tone: "border-accent/20 bg-[#efedff] ui-accent-ink" },
  "unsupported-type": { label: "Not supported", tone: "border-amber-200 bg-amber-50 text-amber-950" },
  "too-large": { label: "Over 50 MB", tone: "border-amber-200 bg-amber-50 text-amber-950" },
  "not-accessible": { label: "No access", tone: "border-destructive/20 bg-destructive/5 text-destructive" },
  folder: { label: "Folder", tone: "border-accent/20 bg-[#efedff] ui-accent-ink" },
};

// Reports the folder-picking test result: how many images inside the folder Killobyte can see.
function describeFolderContents(image: PickedImage) {
  if (!image.folderContents) return null;
  const { imageCount, hasMore } = image.folderContents;
  return `${imageCount}${hasMore ? "+" : ""} ${imageCount === 1 && !hasMore ? "image" : "images"} visible inside`;
}

// Labels why a picked file will or will not be optimized.
function PickedStatusBadge({ status }: { status: PickedImageStatus }) {
  const { label, tone } = STATUS_TREATMENTS[status];
  return (
    <span className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold leading-tight ${tone}`}>{label}</span>
  );
}

type PickedImageTileProps = {
  image: PickedImage;
  onRemove: (imageId: string) => void;
  isDisabled: boolean;
};

// Shows one picked file with its preview, name, status, and a way to drop it from the selection.
export function PickedImageTile({ image, onRemove, isDisabled }: PickedImageTileProps) {
  return (
    <li className="flex flex-col gap-2 rounded-xl border bg-background p-2 shadow-sm">
      <div className="relative aspect-square overflow-hidden rounded-lg bg-surface">
        <DriveThumbnail src={image.thumbnailLink} alt={image.name} />
        <button
          type="button"
          aria-label={`Remove ${image.name}`}
          onClick={() => onRemove(image.id)}
          disabled={isDisabled}
          className="absolute right-1.5 top-1.5 flex size-7 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm transition-colors hover:text-destructive focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50 motion-reduce:transition-none"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
      <p className="truncate text-xs font-medium text-foreground" title={image.name}>{image.name}</p>
      <PickedStatusBadge status={image.status} />
      {image.folderContents && <p className="text-xs text-secondary">{describeFolderContents(image)}</p>}
    </li>
  );
}
