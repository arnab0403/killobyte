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
        "flex min-w-0 flex-col justify-between gap-5 rounded-2xl border bg-background p-4 shadow-[0_4px_18px_rgba(17,17,17,0.05)] sm:p-6",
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
