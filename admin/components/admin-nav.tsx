"use client";

import { LayoutGrid, MailCheck, MonitorUp, Users, UsersRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type NavItem = { label: string; href: "/" | "/beta-requests" | "/users" | "/guests" | "/visitors"; icon: LucideIcon };

const navItems: NavItem[] = [
  { label: "Overview", href: "/", icon: LayoutGrid },
  { label: "Beta requests", href: "/beta-requests", icon: MailCheck },
  { label: "Users", href: "/users", icon: Users },
  { label: "Without an account", href: "/guests", icon: MonitorUp },
  { label: "Visitors", href: "/visitors", icon: UsersRound },
];

// Links the dashboard's sections and marks the one being viewed.
export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto">
      {navItems.map(({ label, href, icon: Icon }) => {
        const isActive = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold ${isActive ? "bg-surface text-foreground" : "text-secondary hover:text-foreground"}`}
          >
            <Icon aria-hidden="true" className="size-4" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
