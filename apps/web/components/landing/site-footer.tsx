import Link from "next/link";
import { BrandLogo } from "./site-header";

const FOOTER_LINKS = [
  { href: "/connect", label: "Sign in" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/gallery", label: "Drive gallery" },
  { href: "/beta", label: "Join the beta" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Service" },
];

// Ends the dark landing page with working links to the current product flow and legal pages.
export function SiteFooter() {
  return (
    <footer className="w-full border-t border-white/5 bg-[color-mix(in_srgb,var(--neutral)_80%,black)] px-6 py-10 md:px-[8%]">
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 sm:flex-row sm:items-center">
        <div className="flex max-w-sm flex-col gap-2">
          <BrandLogo size="sm" tone="dark" />
          <p className="text-xs leading-5 text-(--border-strong)">Make smaller copies of selected Google Drive images while keeping the originals.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-5 text-sm">
          {FOOTER_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-sm text-(--border-strong) transition-colors hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
