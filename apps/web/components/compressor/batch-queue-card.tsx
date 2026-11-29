import Image from "next/image";
import { Image as ImageIcon } from "lucide-react";
import { batch, sampleImage } from "./compressor-data";

const QUEUED_PLACEHOLDER_NUMBERS = [105, 106, 107, 108];

// Thumbnail strip showing which file is being previewed and a few that are queued next.
export function BatchQueueCard() {
  const hiddenFileCount = batch.assetCount - 1 - QUEUED_PLACEHOLDER_NUMBERS.length;

  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-xl border bg-background p-3 shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
        <span className="text-[13px] font-medium text-foreground">
          Batch Queue Preview ({batch.assetCount} Items)
        </span>
        <span className="text-[11px] text-secondary">
          Showing 1 of {batch.assetCount}
        </span>
      </div>
      <div className="flex items-center gap-1.5 overflow-x-auto py-1">
        <div className="relative size-14 shrink-0 overflow-hidden rounded-lg ring-2 ring-accent">
          <Image
            src={sampleImage.url}
            alt="Active file thumbnail"
            fill
            unoptimized
            className="object-cover"
          />
          <span className="ui-accent-selected absolute inset-x-0 bottom-0 text-center font-mono text-[9px] font-semibold leading-3 text-primary-foreground">
            ACTIVE
          </span>
        </div>
        {QUEUED_PLACEHOLDER_NUMBERS.map((number) => (
          <div
            key={number}
            className="relative flex size-14 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border bg-surface-muted opacity-70 transition-opacity hover:opacity-100"
          >
            <ImageIcon className="size-5 text-secondary" />
            <span className="absolute inset-x-0 bottom-0 truncate bg-border px-0.5 text-center font-mono text-[9px] leading-3 text-foreground">
              #{number}
            </span>
          </div>
        ))}
        <div className="flex h-14 shrink-0 items-center justify-center rounded-lg border bg-surface-muted px-3 font-mono text-[11px] text-secondary">
          +{hiddenFileCount} more files
        </div>
      </div>
    </div>
  );
}
