import { Bell, ChevronRight, CircleHelp, Search, User } from "lucide-react";
import { AnimatedButton } from "@/components/motion/animated-action";

// Small square icon button used for the notification and help actions.
function TopbarIconButton({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <AnimatedButton
      variant="icon"
      type="button"
      aria-label={label}
      className="shrink-0"
    >
      {children}
    </AnimatedButton>
  );
}

// Fixed top bar with the workspace breadcrumb, command search, and quick actions.
export function AppTopbar() {
  return (
    <header className="fixed left-0 right-0 top-0 z-40 h-16 border-b bg-background/90 backdrop-blur-xl lg:left-72">
      <div className="flex h-16 w-full items-center justify-between gap-2 px-4 md:gap-6 md:px-8">
        <div className="flex min-w-0 items-center gap-1 text-xs text-secondary sm:gap-1.5 sm:text-sm">
          <span className="font-medium">Workspace</span>
          <ChevronRight className="size-3 shrink-0 sm:size-4" style={{ color: "var(--border-strong)" }} />
          <span className="truncate font-semibold text-foreground">Personal Drive</span>
        </div>

        <div className="flex shrink-0 items-center gap-2 md:gap-4">
          <div className="hidden w-72 items-center gap-2 rounded-lg border bg-surface px-3 py-1.5 text-secondary md:flex">
            <Search className="size-[18px]" />
            <span className="flex-1 text-xs">Search or command...</span>
            <kbd className="rounded border bg-background px-1.5 py-0.5 font-mono text-[10px]">
              ⌘K
            </kbd>
          </div>
          <div className="flex items-center gap-1">
            <TopbarIconButton label="Notifications">
              <Bell className="size-[19px]" />
            </TopbarIconButton>
            <TopbarIconButton label="Help">
              <CircleHelp className="size-[19px]" />
            </TopbarIconButton>
          </div>
          <div className="flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-border">
            <User className="size-[18px]" />
          </div>
        </div>
      </div>
    </header>
  );
}
