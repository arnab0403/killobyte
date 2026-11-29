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
      className="shrink-0 text-tertiary/80 hover:bg-surface-muted md:size-9 md:min-h-9"
    >
      {children}
    </AnimatedButton>
  );
}

// Fixed top bar with the workspace breadcrumb, command search, and quick actions.
export function AppTopbar() {
  return (
    <header className="fixed left-0 right-0 top-0 z-40 h-16 border-b border-border/30 bg-surface/65 backdrop-blur-xl lg:left-72">
      <div className="flex h-16 w-full items-center justify-between gap-2 px-4 md:gap-6 md:px-8 xl:px-10">
        <div className="flex min-w-0 items-center gap-1 text-xs text-tertiary/70 sm:gap-2 sm:text-sm">
          <span className="font-medium">Workspace</span>
          <ChevronRight aria-hidden="true" className="size-3 shrink-0" />
          <span className="truncate font-semibold text-foreground">Personal Drive</span>
        </div>

        <div className="flex shrink-0 items-center gap-2 md:gap-3">
          <div className="hidden h-8 w-72 items-center gap-2 rounded-lg bg-surface-muted px-2.5 text-tertiary/70 md:flex">
            <Search aria-hidden="true" className="size-4 shrink-0" />
            <span className="flex-1 text-sm font-medium">Search or command...</span>
            <kbd className="rounded-md bg-border/25 px-1.5 py-0.5 text-[11px] leading-none">
              ⌘K
            </kbd>
          </div>
          <div className="flex items-center gap-0.5">
            <TopbarIconButton label="Notifications">
              <Bell aria-hidden="true" className="size-4" />
            </TopbarIconButton>
            <TopbarIconButton label="Help">
              <CircleHelp aria-hidden="true" className="size-4" />
            </TopbarIconButton>
          </div>
          <div className="flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <User aria-hidden="true" className="size-4" />
          </div>
        </div>
      </div>
    </header>
  );
}
