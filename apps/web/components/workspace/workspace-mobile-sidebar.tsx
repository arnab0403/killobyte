"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BrandMark } from "@/components/navigation/brand-mark";
import { isRailItemActive, RAIL_NAV_ITEMS } from "@/components/navigation/rail-nav-items";
import { Sidebar, SidebarClose, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import type { CurrentSession } from "@/lib/api/server-session";
import { SignOutButton } from "./sign-out-button";
import { UserAvatar } from "./user-avatar";

// Gives mobile users the same destinations as the desktop rail, plus their signed-in profile.
export function WorkspaceMobileSidebar({ user }: { user: CurrentSession["user"] }) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  // Releases the modal when the desktop rail takes over, including after screen rotation.
  useEffect(() => {
    const desktopViewport = window.matchMedia("(min-width: 48rem)");

    // Closes the mobile menu as soon as the workspace reaches its desktop breakpoint.
    function closeOnDesktop(event: MediaQueryListEvent) {
      if (event.matches) setIsOpen(false);
    }

    desktopViewport.addEventListener("change", closeOnDesktop);
    // Removes the viewport listener when the workspace is left.
    return () => desktopViewport.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <SidebarProvider open={isOpen} onOpenChange={setIsOpen}>
      <SidebarTrigger type="button" aria-label="Open navigation menu" className="ui-action-icon -ml-2.5 shrink-0 md:hidden">
        <Menu aria-hidden="true" className="size-5" />
      </SidebarTrigger>
      <Sidebar heading={<><BrandMark /> Workspace</>}>
        <nav data-slot="sidebar-content" aria-label="Main navigation" className="min-h-0 flex-1 overflow-y-auto p-3">
          <ul data-slot="sidebar-menu" className="space-y-1">
            {RAIL_NAV_ITEMS.map(
              // Shares route matching with the desktop rail and closes the sheet on selection.
              (item) => {
                const Icon = item.icon;
                const isActive = isRailItemActive(pathname, item);
                return (
                  <li key={item.href} data-slot="sidebar-menu-item">
                    <SidebarClose asChild>
                      <Link
                        href={item.href}
                        aria-current={isActive ? "page" : undefined}
                        className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-accent ${isActive ? "bg-accent/10 ui-accent-ink" : "hover:bg-sidebar-accent"}`}
                      >
                        <Icon aria-hidden="true" className="size-4 shrink-0" />
                        {item.label}
                      </Link>
                    </SidebarClose>
                  </li>
                );
              },
            )}
          </ul>
        </nav>
        <div data-slot="sidebar-footer" className="flex shrink-0 flex-col gap-3 border-t border-sidebar-border p-4">
          <div className="flex items-center gap-3">
            <UserAvatar name={user.name} avatarUrl={user.avatarUrl} />
            <div className="min-w-0">
              <p className="wrap-anywhere text-sm font-semibold text-foreground">{user.name}</p>
              <p className="wrap-anywhere text-xs text-secondary">{user.email}</p>
            </div>
          </div>
          <SignOutButton />
        </div>
      </Sidebar>
    </SidebarProvider>
  );
}
