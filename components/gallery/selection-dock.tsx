import { ArrowRight } from "lucide-react";
import { motion } from "motion/react";

type SelectionDockProps = {
  selectedCount: number;
  selectedTotalMegabytes: number;
  estimatedSavingsMegabytes: number;
  onClear: () => void;
  onCompress: () => void;
};

// Floating bar at the bottom of the content area (centered beside the sidebar) that summarizes the selection and starts compression.
// It fades in while rising from below, and fades out the same way when removed (see AnimatePresence in GalleryView).
export function SelectionDock({
  selectedCount,
  selectedTotalMegabytes,
  estimatedSavingsMegabytes,
  onClear,
  onCompress,
}: SelectionDockProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 48 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{
        opacity: 0,
        y: 48,
        transition: { duration: 0.35, ease: [0.55, 0, 1, 0.45] },
      }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-none fixed inset-x-0 bottom-6 z-40 flex justify-center lg:left-72"
    >
      <aside className="pointer-events-auto flex items-center gap-5 rounded-[14px] border border-tertiary bg-neutral px-5 py-2.5 text-white shadow-[0_16px_40px_rgba(0,0,0,0.35)] backdrop-blur-md">
      <div className="flex items-center gap-3 whitespace-nowrap">
        <span className="text-[13px] font-semibold tracking-tight">
          {selectedCount} selected
        </span>
        <span className="text-[11px] text-secondary">·</span>
        <div className="text-[13px] text-white/70">
          {Math.round(selectedTotalMegabytes)} MB ·{" "}
          <span className="font-medium text-white">
            could save ~{Math.round(estimatedSavingsMegabytes)} MB
          </span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onClear}
          className="px-2.5 py-1.5 text-[13px] font-medium text-white/60 transition-colors hover:text-white"
        >
          Clear
        </button>
        <button
          type="button"
          onClick={onCompress}
          className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-background px-4 py-1.5 text-[13px] font-semibold text-primary shadow-sm transition-colors hover:bg-surface-muted"
        >
          <span>Compress {selectedCount}</span>
          <ArrowRight className="size-3.5" />
        </button>
      </div>
      </aside>
    </motion.div>
  );
}
