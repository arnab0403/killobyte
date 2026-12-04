"use client";

import { LogIn } from "lucide-react";
import { usePathname } from "next/navigation";
import { IconRailLink } from "./icon-rail-link";
import { isRailItemActive, RAIL_NAV_ITEMS } from "./rail-nav-items";

// Lists the product routes and marks the current section for assistive technology.
export function IconRailNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Main navigation" className="flex flex-col gap-4">
      {RAIL_NAV_ITEMS.map((item) => (
        <IconRailLink key={item.href} item={item} isActive={isRailItemActive(pathname, item)} />
      ))}
    </nav>
  );
}

// Gives public pages a sign-in action in the rail footer.
export function RailSignInLink() {
  const pathname = usePathname();
  return <IconRailLink item={{ label: "Sign in", href: "/connect", icon: LogIn }} isActive={pathname === "/connect"} />;
}
