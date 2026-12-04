"use client";

import Link from "next/link";
import type { RailNavItem } from "./rail-nav-items";

// Renders one keyboard accessible rail destination with its active state.
export function IconRailLink({ item, isActive }: { item: RailNavItem; isActive: boolean }) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      aria-current={isActive ? "page" : undefined}
      className="flex min-h-11 min-w-11 flex-col items-center justify-center gap-1 rounded-lg px-1 py-1.5 transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none"
    >
      <span className={`flex size-8 items-center justify-center rounded-full ${isActive ? "bg-accent text-accent-foreground" : "text-foreground"}`}>
        <Icon aria-hidden="true" className="size-4" />
      </span>
      <span className={`text-[11px] font-medium ${isActive ? "text-accent" : "text-foreground"}`}>{item.label}</span>
    </Link>
  );
}
