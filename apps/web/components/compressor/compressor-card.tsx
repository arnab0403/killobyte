import { cn } from "@/lib/utils";

// White bordered panel used by every card on the Compressor page.
export function CompressorCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-3 rounded-xl border bg-background p-4 shadow-[0_4px_18px_rgba(17,17,17,0.05)] sm:p-6", className)}>
      {children}
    </div>
  );
}

// Card title with a muted hint on the right.
export function CardHeading({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
      <span className="text-sm font-semibold text-foreground">{title}</span>
      {hint && <span className="text-[11px] text-secondary">{hint}</span>}
    </div>
  );
}
