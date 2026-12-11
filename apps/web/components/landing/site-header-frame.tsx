"use client";

import { cn } from "@/lib/utils";
import { useScrolledPast } from "./use-scrolled-past";

const SCROLL_DISTANCE_BEFORE_BACKDROP = 24;

// Fixed header shell that gains a dark, blurred backdrop once visitors scroll onto the light sections below the hero.
export function SiteHeaderFrame({ children }: { children: React.ReactNode }) {
  const showBackdrop = useScrolledPast(SCROLL_DISTANCE_BEFORE_BACKDROP);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-40 transition-[background-color,box-shadow,backdrop-filter] duration-300 motion-reduce:transition-none",
        showBackdrop && "bg-neutral/95 shadow-[0_1px_0_rgb(255_255_255/0.06),0_8px_24px_rgb(9_9_11/0.18)] backdrop-blur-md",
      )}
    >
      {children}
    </header>
  );
}
