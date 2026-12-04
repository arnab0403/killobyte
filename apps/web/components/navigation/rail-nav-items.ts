import { ArrowLeftRight, ArrowUp, Images, LayoutGrid, type LucideIcon } from "lucide-react";

export type RailNavItem = { label: string; href: string; icon: LucideIcon };

export const RAIL_NAV_ITEMS: RailNavItem[] = [
  { label: "Compress", href: "/", icon: ArrowUp },
  { label: "Dashboard", href: "/dashboard", icon: LayoutGrid },
  { label: "Gallery", href: "/gallery", icon: Images },
  { label: "Activity", href: "/activity", icon: ArrowLeftRight },
];

// Highlights the matching workspace section and the gallery's compression routes.
export function isRailItemActive(pathname: string, item: RailNavItem) {
  if (item.href === "/") return pathname === "/";
  if (item.href === "/gallery" && ["/compressor", "/drive-job"].some((route) => pathname === route || pathname.startsWith(`${route}/`))) return true;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
