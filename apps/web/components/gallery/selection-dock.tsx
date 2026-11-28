import { LoaderCircle, Minimize2 } from "lucide-react";
import { motion, useIsPresent, useReducedMotion } from "motion/react";
import { AnimatedButton } from "@/components/motion/animated-action";

type SelectionDockProps = {
  selectedCount: number;
  selectedTotalMegabytes: number;
  estimatedSavingsMegabytes: number;
  // Text describing the running job, or null when nothing is being compressed.
  progressLabel: string | null;
  onClear: () => void;
  onCompress: () => void;
};

// Floating bar at the bottom of the content area (centered beside the sidebar) that summarizes the selection and starts compression.
// The exiting dock stops accepting input as soon as the selection is cleared.
export function SelectionDock({
  selectedCount,
  selectedTotalMegabytes,
  estimatedSavingsMegabytes,
  progressLabel,
  onClear,
  onCompress,
}: SelectionDockProps) {
  const isPresent = useIsPresent();
  const reduceMotion = useReducedMotion();
  const hiddenState = { opacity: 0, y: reduceMotion ? 0 : 10 };
  const isCompressing = progressLabel !== null;

  return (
    <motion.div
      initial={hiddenState}
      animate={{ opacity: 1, y: 0 }}
      exit={hiddenState}
      transition={{ duration: reduceMotion ? 0 : 0.18 }}
      inert={!isPresent}
      className="pointer-events-none fixed inset-x-0 bottom-6 z-40 flex justify-center px-3 lg:left-72"
    >
      <aside className="pointer-events-auto flex max-w-full flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl border border-white/15 bg-neutral/95 px-3 py-2 text-white shadow-[0_12px_40px_rgba(25,19,57,0.32)] backdrop-blur-md sm:px-5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 sm:gap-x-3">
          <span className="text-[13px] font-semibold tracking-tight">
            {selectedCount} selected
          </span>
          <span className="text-[11px] text-white/65">·</span>
          <div className="text-[13px] tabular-nums text-white/75">
            {Math.round(selectedTotalMegabytes)} MB ·{" "}
            <span className="font-medium text-white">
              could save ~{Math.round(estimatedSavingsMegabytes)} MB
            </span>
          </div>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <AnimatedButton
            variant="plain"
            onClick={onClear}
            disabled={isCompressing}
            className="min-h-9 rounded-md px-2.5 py-1.5 text-[13px] font-medium text-white/75 transition-colors hover:bg-white/10 hover:text-white motion-reduce:transition-none"
          >
            Clear
          </AnimatedButton>
          <AnimatedButton
            variant="secondary"
            onClick={onCompress}
            disabled={isCompressing}
            aria-busy={isCompressing}
            className="min-h-9 gap-1.5 rounded-lg px-3 py-1.5 text-[13px]"
          >
            {isCompressing ? (
              <LoaderCircle className="size-3.5 motion-safe:animate-spin" />
            ) : (
              <Minimize2 className="size-3.5" />
            )}
            <span role="status">{progressLabel ?? `Compress ${selectedCount}`}</span>
          </AnimatedButton>
        </div>
      </aside>
    </motion.div>
  );
}
