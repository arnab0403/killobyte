import { cn } from "@/lib/utils";

type DashboardCardProps = {
  children: React.ReactNode;
  className?: string;
};

// White rounded panel used by every card on the dashboard.
export function DashboardCard({ children, className }: DashboardCardProps) {
  return (
    <div
      className={cn(
        "flex flex-col justify-between gap-5 rounded-2xl border bg-background p-6 shadow-sm",
        className,
      )}
    >
      {children}
    </div>
  );
}

// Small uppercase monospace caption used as a card title.
export function MonoLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-secondary">
      {children}
    </span>
  );
}
