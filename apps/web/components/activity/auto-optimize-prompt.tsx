import Link from "next/link";
import { Workflow } from "lucide-react";

// Closing prompt that offers background optimization or another manual run.
export function AutoOptimizePrompt() {
  return (
    <div className="flex flex-col items-start justify-between gap-3 rounded-xl border bg-surface p-6 md:flex-row md:items-center">
      <div className="flex items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-surface-muted">
          <Workflow className="size-[22px] text-foreground" />
        </div>
        <div className="flex flex-col">
          <span className="text-[15px] font-medium text-foreground">
            Enable Automatic Background Optimization?
          </span>
          <span className="text-[13px]">
            Killobyte can watch your Google Drive &quot;Camera Uploads&quot;
            folder and silently compress incoming raw media locally via
            background Service Workers.
          </span>
        </div>
      </div>
      <div className="flex w-full shrink-0 items-center justify-end gap-1.5 md:w-auto">
        <Link
          href="/gallery"
          className="rounded-lg border bg-background px-3.5 py-2 text-[13px] font-semibold text-foreground shadow-sm transition-colors hover:bg-surface-muted"
        >
          Optimize Another Folder
        </Link>
        <button
          type="button"
          className="rounded-lg bg-primary px-4 py-2 text-[13px] font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-tertiary"
        >
          Configure Auto-Rule
        </button>
      </div>
    </div>
  );
}
