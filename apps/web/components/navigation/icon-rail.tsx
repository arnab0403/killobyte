import Link from "next/link";
import { BrandMark } from "./brand-mark";
import { IconRailNav } from "./icon-rail-nav";

// Keeps compact navigation fixed beside pages from the tablet breakpoint upward.
export function IconRail({ footer }: { footer?: React.ReactNode }) {
  return (
    <aside className="fixed left-0 top-0 z-50 hidden h-full w-22 flex-col items-center border-r bg-background px-2 py-5 md:flex">
      <Link href="/" aria-label="Killobyte home" className="rounded-lg p-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
        <BrandMark />
      </Link>
      <div className="mt-8"><IconRailNav /></div>
      {footer && <div className="mt-auto flex w-full flex-col items-center gap-3 pb-1">{footer}</div>}
    </aside>
  );
}
