import { Lock } from "lucide-react";

// Banner reminding the user that compression runs locally and files never leave the browser.
export function PrivacyAssuranceBanner() {
  return (
    <div className="flex w-full flex-col justify-between gap-4 rounded-xl border bg-background p-4 shadow-sm sm:flex-row sm:items-center">
      <div className="flex items-start gap-3 sm:items-center">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-surface-muted text-foreground">
          <Lock className="size-5" />
        </div>
        <div className="flex flex-col">
          <span className="flex items-center gap-2 text-xs font-bold text-foreground">
            Zero-Knowledge WebAssembly Architecture
            <span className="rounded border bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold">
              RFC-8446
            </span>
          </span>
          <span className="text-xs text-secondary">
            All compression is executed purely client-side in your local browser
            sandbox. Your original photographs and private assets never touch a
            remote backend server.
          </span>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3 self-end sm:self-auto">
        <span className="flex items-center gap-1.5 rounded border bg-surface-muted px-2.5 py-1 font-mono text-[11px] text-foreground">
          <span className="size-2 rounded-full bg-primary" /> Local WASM Active
        </span>
        <button
          type="button"
          className="text-xs font-bold text-foreground underline transition-colors hover:text-secondary"
        >
          Inspect Sandboxing
        </button>
      </div>
    </div>
  );
}
