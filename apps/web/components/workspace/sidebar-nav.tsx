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
  { label: "Dashboard", href: "/dashboard", icon: LayoutGrid },
  { label: "Drive Gallery", href: "/gallery", icon: Images },
  { label: "Compressor", href: "/compressor", icon: SlidersHorizontal },
  { label: "Activity & Jobs", href: "/activity", icon: ArrowLeftRight },
  { label: "Privacy & Keys", href: "/privacy", icon: KeyRound },
  { label: "Settings", href: "/settings", icon: Settings },
];

// Main workspace navigation that highlights the page the user is currently on.
export function SidebarNav() {
  const currentPath = usePathname();

  return (
    <nav className="flex flex-col gap-1">
      {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
        // Sub-pages such as /compressor/running keep their parent section highlighted.
        const isActive = currentPath === href || currentPath.startsWith(`${href}/`);

        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none ${
              isActive
                ? "bg-accent/10 font-semibold ui-accent-ink shadow-[inset_3px_0_var(--accent)]"
                : "text-secondary hover:bg-surface hover:text-foreground"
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
