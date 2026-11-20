import { cn } from "@/lib/utils";

type LandingCardProps = {
  children: React.ReactNode;
  className?: string;
};

// White bordered card used by the architecture, feature, and testimonial grids.
export function LandingCard({ children, className }: LandingCardProps) {
  return (
    <div
      className={cn(
        "flex h-full flex-col justify-between rounded-xl border bg-background p-6 shadow-sm",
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
