import { EllipsisVertical, ShieldCheck, User } from "lucide-react";
import Link from "next/link";
import { driveAccount } from "@/components/dashboard/dashboard-mock-data";
import { SidebarNav } from "./sidebar-nav";

// Circular brand mark shown beside the product name.
function BrandMark() {
  return (
    <div className="flex size-8 items-center justify-center rounded-md bg-surface-muted text-tertiary">
      <svg
        className="size-[18px]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        viewBox="0 0 24 24"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 3v18M3 12h18" strokeOpacity="0.4" />
        <circle cx="12" cy="12" r="4" strokeDasharray="2 2" />
      </svg>
    </div>
  );
}

// Signed-in account row at the bottom of the sidebar.
function AccountRow() {
  return (
    <div className="flex cursor-pointer items-center justify-between rounded-lg p-2 transition-colors hover:bg-surface-muted">
      <div className="flex items-center gap-2.5">
        <div className="flex size-8 items-center justify-center rounded-full bg-surface-muted text-tertiary">
          <User className="size-[18px]" />
        </div>
        <div className="flex flex-col">
          <span className="text-xs font-semibold text-foreground">
            {driveAccount.email}
          </span>
          <span className="text-[10px] font-medium uppercase tracking-wider text-secondary">
            Standard Access
          </span>
        </div>
      </div>
      <EllipsisVertical className="size-[18px] text-secondary" />
    </div>
  );
}

// Keeps workspace navigation and account details accessible beside desktop pages.
export function AppSidebar() {
  return (
    <aside className="fixed left-0 top-0 z-50 hidden h-full w-72 flex-col justify-between border-r border-border/50 bg-surface p-5 lg:flex">
      <div className="flex flex-col gap-5">
        <Link href="/" className="flex items-center gap-2.5 px-1 py-0.5">
          <BrandMark />
          <div className="flex flex-col">
            <span className="text-lg font-semibold leading-none tracking-tight text-foreground">
              Killobyte
            </span>
            <span className="mt-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.12em] text-secondary">
              Studio v2.4
            </span>
          </div>
        </Link>
        <SidebarNav />
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2 rounded-lg border border-transparent bg-surface-muted px-3 py-2 text-tertiary">
          <ShieldCheck className="size-[17px]" />
          <span className="text-xs font-semibold">WASM Sandboxed: Zero-Upload</span>
        </div>
        <AccountRow />
      </div>
    </aside>
  );
}
