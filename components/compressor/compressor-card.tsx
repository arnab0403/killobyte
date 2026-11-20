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
    <div className={cn("flex flex-col gap-3 rounded-xl border bg-background p-6", className)}>
      {children}
    </div>
  );
}

// Card title with a muted hint on the right.
export function CardHeading({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[13px] font-medium text-foreground">{title}</span>
      {hint && <span className="text-[11px] text-secondary">{hint}</span>}
    </div>
  );
}
