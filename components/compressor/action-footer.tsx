import { AnimatedLink } from "@/components/motion/animated-action";
import { ArrowLeft, ArrowRight, Info, Zap } from "lucide-react";
import { batch } from "./compressor-data";

// Sticky bottom bar with the back link and the button that starts the batch compression.
export function ActionFooter() {
  return (
    <div className="sticky bottom-4 z-30 flex items-center justify-between rounded-xl border bg-background/95 p-3 shadow-lg backdrop-blur-md">
      <div className="flex items-center gap-3">
        <AnimatedLink
          href="/gallery"
          variant="icon"
          aria-label="Back to Gallery"
          title="Back to Gallery"
          className="border bg-surface/55 text-foreground"
        >
          <ArrowLeft className="size-5" />
        </AnimatedLink>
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
        <AnimatedLink
          href="/drive-job"
          className="group min-h-11 gap-1.5 px-2.5 text-center sm:px-3"
        >
          <Zap className="size-[18px]" />
          <span className="text-[13px] font-semibold tracking-wide">
            Proceed to Compress
          </span>
          <span className="rounded bg-white/20 px-1.5 py-0.5 font-mono text-[11px] font-medium">
            {batch.assetCount} Files
          </span>
          <ArrowRight className="size-[18px] shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
        </AnimatedLink>
      </div>
    </div>
  );
}
