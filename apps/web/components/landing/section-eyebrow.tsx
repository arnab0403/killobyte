import { cn } from "@/lib/utils";

type SectionEyebrowProps = {
  children: React.ReactNode;
  className?: string;
};

// Small uppercase monospace label shown above section headings.
export function SectionEyebrow({ children, className }: SectionEyebrowProps) {
  return (
    <span
      className={cn(
        "block font-mono text-[11px] uppercase tracking-wider text-secondary",
        className,
      )}
    >
      {children}
    </span>
  );
}
