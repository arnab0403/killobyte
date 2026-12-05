import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { CurrentSession } from "@/lib/api/server-session";
import { UserAvatar } from "./user-avatar";
import { WorkspaceMobileSidebar } from "./workspace-mobile-sidebar";

// Gives mobile users a navigation trigger and desktop users a signed-in profile summary.
export function AppTopbar({ user }: { user: CurrentSession["user"] }) {
  return (
    <header className="fixed left-0 right-0 top-0 z-40 h-16 border-b border-border/30 bg-surface/65 backdrop-blur-xl md:left-20">
      <div className="mx-auto flex h-16 w-full max-w-[1520px] items-center justify-between gap-3 px-4 md:px-8">
        <div className="flex min-w-0 items-center gap-2">
          <WorkspaceMobileSidebar user={user} />
          <div className="flex min-w-0 items-center gap-2 text-sm">
            <Link href="/dashboard" className="font-medium text-secondary hover:text-foreground">Workspace</Link>
            <ChevronRight aria-hidden="true" className="size-3 shrink-0 text-secondary" />
            <span className="truncate font-semibold text-foreground">Personal Drive</span>
          </div>
        </div>
        <div className="hidden items-center gap-2 md:flex">
          <span className="max-w-48 truncate text-xs font-semibold text-foreground">{user.name}</span>
          <UserAvatar name={user.name} avatarUrl={user.avatarUrl} className="size-8" />
        </div>
      </div>
    </header>
  );
}
