import Link from "next/link";
import { LANDING_GUTTER_CLASSES } from "./landing-layout";
import { BrandLogo } from "./site-header";

// Ends the landing page with working links to the current product flow.
export function SiteFooter() {
  return (
    <footer className={`w-full border-t bg-surface py-10 ${LANDING_GUTTER_CLASSES}`}>
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
        <div className="flex max-w-sm flex-col gap-2">
          <BrandLogo size="sm" />
          <p className="text-xs leading-5">Make smaller copies of selected Google Drive images while keeping the originals.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-5 text-sm text-secondary">
          <Link href="/connect" className="hover:text-foreground">Sign in</Link>
          <Link href="/dashboard" className="hover:text-foreground">Dashboard</Link>
          <Link href="/gallery" className="hover:text-foreground">Drive gallery</Link>
          <Link href="/privacy" className="hover:text-foreground">Privacy Policy</Link>
          <Link href="/terms" className="hover:text-foreground">Terms of Service</Link>
        </nav>
      </div>
    </footer>
  );
}
