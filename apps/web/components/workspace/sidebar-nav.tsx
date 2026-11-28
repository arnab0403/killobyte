"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  Images,
  KeyRound,
  LayoutGrid,
  Settings,
  SlidersHorizontal,
} from "lucide-react";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutGrid, showInSidebar: false },
  { label: "Drive Gallery", href: "/gallery", icon: Images, showInSidebar: true },
  { label: "Compressor", href: "/compressor", icon: SlidersHorizontal, showInSidebar: false },
  { label: "Activity & Jobs", href: "/activity", icon: ArrowLeftRight, showInSidebar: true },
  { label: "Privacy & Keys", href: "/privacy", icon: KeyRound, showInSidebar: false },
  { label: "Settings", href: "/settings", icon: Settings, showInSidebar: false },
];

const visibleNavItems = NAV_ITEMS.filter(
  // Keeps existing destinations available for future sidebar changes.
  ({ showInSidebar }) => showInSidebar,
);

// Main workspace navigation that highlights the page the user is currently on.
export function SidebarNav() {
  const currentPath = usePathname();

  return (
    <nav className="flex flex-col gap-1">
      {visibleNavItems.map(({ label, href, icon: Icon }) => {
        // Sub-pages such as /compressor/running keep their parent section highlighted.
        const isActive = currentPath === href || currentPath.startsWith(`${href}/`);

        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none ${
              isActive
                ? "bg-background/70 text-foreground shadow-sm"
                : "text-tertiary/80 hover:bg-surface-muted hover:text-foreground"
            }`}
          >
            <Icon className="size-[19px]" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
