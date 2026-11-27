import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { batch } from "./compressor-data";

// Breadcrumb, page title, and batch status pills at the top of the Compressor page.
export function CompressorHeader() {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-1.5 text-[13px] text-secondary">
        <Link href="/gallery" className="transition-colors hover:text-foreground">
          Drive Gallery
        </Link>
        <ChevronRight className="size-3.5" />
        <span className="rounded border bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground">
          Batch #{batch.number}
        </span>
        <ChevronRight className="size-3.5" />
        <span className="font-semibold text-foreground">Compression Settings</span>
      </div>

      <div className="flex flex-col gap-1.5 pt-1.5 md:flex-row md:items-baseline md:justify-between">
        <div>
          <h1 className="text-[32px] font-semibold leading-10 tracking-tight">
            Configure Compression Settings
          </h1>
          <p className="mt-0.5 text-[15px] leading-6">
            Fine-tune output format, perceptual quality, and dimensions for{" "}
            {batch.assetCount} selected files.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start md:self-auto">
          <div className="flex items-center gap-1 rounded-full border bg-background px-2 py-1 font-mono text-[11px] font-medium text-foreground">
            <span className="size-1.5 rounded-full bg-primary" />
            <span>WASM Core Active</span>
          </div>
          <div className="rounded-full border bg-surface-muted px-2 py-1 font-mono text-[11px] text-secondary">
            {batch.assetCount} Assets Selected
          </div>
        </div>
      </div>
    </div>
  );
}
