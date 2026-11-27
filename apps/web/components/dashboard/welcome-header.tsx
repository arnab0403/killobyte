import { WandSparkles } from "lucide-react";
import {
  driveAccount,
  recoverableGigabytes,
  usedPercent,
} from "./dashboard-mock-data";

// Greeting, connection status, and recoverable-space summary at the top of the dashboard.
export function WelcomeHeader() {
  return (
    <div className="flex flex-col justify-between gap-6 border-b pb-2 lg:flex-row lg:items-center">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-wider text-secondary">
          <span>Telemetry / Storage Node 01</span>
          <span className="size-1 rounded-full bg-[var(--border-strong)]" />
          <span className="normal-case">v2.4.1 WASM-Runtime</span>
        </div>

        <h1 className="text-3xl font-semibold tracking-tight lg:text-4xl">
          Welcome back, {driveAccount.firstName}. Your Google Drive is{" "}
          <span className="text-amber-800 decoration-amber-300 underline-offset-8">
            {Math.round(usedPercent)}% full
          </span>
          .
        </h1>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <div className="flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs font-medium shadow-sm">
            <span className="font-semibold text-foreground">
              {driveAccount.email}
            </span>
            <span className="size-1.5 rounded-full bg-emerald-600" />
            <span className="font-mono text-[11px] text-secondary">
              Connected &amp; Synced
            </span>
          </div>
          <span className="font-mono text-xs text-secondary">
            Last pinged 34s ago
          </span>
          <div className="hidden items-center gap-2 rounded-full border border-accent/20 bg-accent/10 px-3 py-1.5 text-xs font-medium sm:inline-flex">
            <WandSparkles className="size-[15px] ui-accent-ink" />
            <span className="font-mono text-[11px] text-secondary">
              Recoverable:
            </span>
            <span className="text-sm font-extrabold tabular-nums ui-accent-ink">
              ~{recoverableGigabytes} GB
            </span>
            <span className="rounded bg-background/80 px-1.5 py-0.5 font-mono text-[10px] font-bold ui-accent-ink">
              -68%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
