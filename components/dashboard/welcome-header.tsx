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
          <span className="underline decoration-[var(--border-strong)] underline-offset-8">
            {Math.round(usedPercent)}% full
          </span>
          .
        </h1>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <div className="flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs font-medium shadow-sm">
            <span className="font-semibold text-foreground">
              {driveAccount.email}
            </span>
            <span className="size-1.5 animate-pulse rounded-full bg-primary" />
            <span className="font-mono text-[11px] text-secondary">
              Connected &amp; Synced
            </span>
          </div>
          <span className="font-mono text-xs text-secondary">
            Last pinged 34s ago
          </span>
          <div className="hidden items-center gap-2 rounded-full border bg-surface-muted px-3 py-1 text-xs font-medium sm:inline-flex">
            <WandSparkles className="size-[15px] text-foreground" />
            <span className="font-mono text-[11px] text-secondary">
              Recoverable:
            </span>
            <span className="font-mono text-[11px] font-bold text-foreground">
              ~{recoverableGigabytes} GB
            </span>
            <span className="rounded border bg-surface-muted px-1 font-mono text-[10px] font-bold text-foreground">
              -68%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
