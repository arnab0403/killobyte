import Link from "next/link";
import { ArrowLeft, ArrowRight, Info, Zap } from "lucide-react";
import { batch } from "./compressor-data";

// Sticky bottom bar with the back link and the button that starts the batch compression.
export function ActionFooter() {
  return (
    <div className="sticky bottom-4 z-30 flex items-center justify-between rounded-xl border bg-background/95 p-3 shadow-lg backdrop-blur-md">
      <div className="flex items-center gap-3">
        <Link
          href="/gallery"
          aria-label="Back to Gallery"
          title="Back to Gallery"
          className="flex size-10 items-center justify-center rounded-lg border bg-surface-muted text-foreground transition-colors hover:bg-border"
        >
          <ArrowLeft className="size-5" />
        </Link>
        <div className="hidden items-center gap-1.5 text-xs text-secondary sm:flex">
          <Info className="size-4" />
          <span>
            Original files remain intact &amp; safely accessible in your Drive
            backup directory
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          className="hidden rounded-lg border bg-background px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:bg-surface-muted md:flex"
        >
          Save Settings as Default
        </button>
        <Link
          href="/compressor/running"
          className="group flex h-10 items-center gap-1.5 rounded-lg bg-primary px-3 text-primary-foreground shadow transition-all hover:bg-tertiary"
        >
          <Zap className="size-[18px]" />
          <span className="text-[13px] font-semibold tracking-wide">
            Proceed to Compress
          </span>
          <span className="rounded bg-white/20 px-1.5 py-0.5 font-mono text-[11px] font-medium">
            {batch.assetCount} Files
          </span>
          <ArrowRight className="size-[18px] transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </div>
  );
}
