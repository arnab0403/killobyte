"use client";

import { Download, Image as ImageIcon, LoaderCircle, X } from "lucide-react";
import { formatFileSize } from "@/components/gallery/gallery-data";
import { AnimatedButton } from "@/components/motion/animated-action";
import { buildOptimisedFileName } from "./local-compression-files";
import { isAwaitingCompression, type LocalImage } from "./use-local-compression";

type LocalCompressionQueueProps = {
  images: LocalImage[];
  isCompressing: boolean;
  onCompress: () => void;
  onRemove: (id: number) => void;
  onClear: () => void;
  isLimitReached: boolean;
};

// Saves a compressed copy to the visitor's device.
function downloadCompressedImage(compressed: Blob, fileName: string) {
  const url = URL.createObjectURL(compressed);
  const link = document.createElement("a");
  link.href = url;
  link.download = buildOptimisedFileName(fileName);
  link.click();
  URL.revokeObjectURL(url);
}

// Describes an image's size change, progress or problem in one line.
function describeImage({ file, state }: LocalImage) {
  const originalSize = formatFileSize(file.size);

  switch (state.status) {
    case "ready":
      return `${originalSize} · Ready to compress`;
    case "compressing":
      return `${originalSize} · Compressing…`;
    case "done": {
      const savingPercent = ((1 - state.compressed.size / file.size) * 100).toFixed(1);
      return `${originalSize} → ${formatFileSize(state.compressed.size)} · ${savingPercent}% smaller`;
    }
    default:
      return state.error;
  }
}

type QueueItemRowProps = {
  image: LocalImage;
  isCompressing: boolean;
  onRemove: (id: number) => void;
};

// One chosen image with its status and the actions available for it.
function QueueItemRow({ image, isCompressing, onRemove }: QueueItemRowProps) {
  const { id, file, state } = image;
  const hasProblem = state.status === "failed" || state.status === "rejected";
  const Icon = state.status === "compressing" ? LoaderCircle : ImageIcon;

  return (
    <li className="flex items-center justify-between gap-2 rounded-lg bg-surface p-2">
      <div className="flex min-w-0 items-center gap-2">
        <Icon
          aria-hidden="true"
          className={`size-[18px] shrink-0 text-secondary ${
            state.status === "compressing" ? "animate-spin motion-reduce:animate-none" : ""
          }`}
        />
        <div className="min-w-0">
          <span className="block truncate text-[13px] font-semibold text-foreground">{file.name}</span>
          <span className={`block font-mono text-[11px] ${hasProblem ? "text-destructive" : "text-secondary"}`}>
            {describeImage(image)}
          </span>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {state.status === "done" && (
          <AnimatedButton
            variant="secondary"
            aria-label={`Download compressed ${file.name}`}
            onClick={() => downloadCompressedImage(state.compressed, file.name)}
            className="min-h-8 px-3 text-xs"
          >
            <Download aria-hidden="true" className="size-3.5" />
            Download
          </AnimatedButton>
        )}
        <AnimatedButton
          variant="icon"
          aria-label={`Remove ${file.name}`}
          disabled={isCompressing}
          onClick={() => onRemove(id)}
          className="min-h-8 w-8"
        >
          <X className="size-4" />
        </AnimatedButton>
      </div>
    </li>
  );
}

// The chosen images with the controls to compress or clear them.
export function LocalCompressionQueue({
  images,
  isCompressing,
  onCompress,
  onRemove,
  onClear,
  isLimitReached,
}: LocalCompressionQueueProps) {
  const waitingCount = images.filter(isAwaitingCompression).length;
  const doneCount = images.filter((image) => image.state.status === "done").length;

  return (
    <div className="mt-6 flex flex-col gap-3">
      <p aria-live="polite" className="font-mono text-[11px]">
        {images.length} {images.length === 1 ? "image" : "images"} · {doneCount} compressed
      </p>
      <ul className="flex flex-col gap-2">
        {images.map((image) => (
          <QueueItemRow key={image.id} image={image} isCompressing={isCompressing} onRemove={onRemove} />
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <AnimatedButton variant="secondary" disabled={isCompressing} onClick={onClear}>
          Clear all
        </AnimatedButton>
        <AnimatedButton disabled={isCompressing || waitingCount === 0 || isLimitReached} onClick={onCompress}>
          {isCompressing ? "Compressing…" : "Compress"}
        </AnimatedButton>
      </div>
    </div>
  );
}
