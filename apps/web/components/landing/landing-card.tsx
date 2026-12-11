import { cn } from "@/lib/utils";

const CARD_TONE_CLASSES = {
  light: "border bg-background shadow-[0_4px_16px_rgba(17,17,17,0.04)]",
  dark: "border border-tertiary bg-white/3 shadow-none transition-colors hover:bg-white/5 motion-reduce:transition-none",
};

type LandingCardProps = {
  children: React.ReactNode;
  className?: string;
  tone?: keyof typeof CARD_TONE_CLASSES;
};

// Bordered card used by the landing grids, in a white version or a translucent version for the dark stage.
export function LandingCard({ children, className, tone = "light" }: LandingCardProps) {
  return (
    <div
      className={cn(
        "flex h-full flex-col justify-between rounded-xl p-5 md:p-6",
        CARD_TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </div>
  );
}

type CodeChipProps = {
  children: React.ReactNode;
  className?: string;
};

// Small monospace tag for badges and technical captions inside cards.
export function CodeChip({ children, className }: CodeChipProps) {
  return (
    <span
      className={cn(
        "rounded border bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] text-secondary",
        className,
      )}
    >
      {children}
    </span>
  );
}
