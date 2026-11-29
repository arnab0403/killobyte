import Link from "next/link";
import { LANDING_GUTTER_CLASSES } from "./landing-layout";
import { BrandLogo } from "./site-header";

const FOOTER_LINK_GROUPS = [
  {
    title: "Architecture",
    links: [
      "WebAssembly Core",
      "Client-Side Sandboxing",
      "Direct Drive REST API",
      "Zero Server Cache",
    ],
  },
  {
    title: "Trust & Privacy",
    links: ["Security Model", "Google OAuth Scopes", "Audit Reports", "Privacy Policy"],
  },
  {
    title: "Resources",
    links: ["Documentation", "Benchmarks", "Changelog", "System Status"],
  },
];

const LEGAL_LINKS = ["Terms", "Security", "Cookies"];

// Site footer with the brand blurb, link columns, and legal links.
export function SiteFooter() {
  return (
    <footer className={`w-full border-t bg-surface py-14 md:py-20 ${LANDING_GUTTER_CLASSES}`}>
      <div className="grid grid-cols-1 gap-8 pb-8 md:grid-cols-5">
        <div className="flex flex-col gap-3 md:col-span-2">
          <BrandLogo size="sm" />
          <p className="max-w-sm text-xs leading-4">
            High-performance, zero-knowledge Google Drive image compression.
            Media remains securely processed inside your browser sandbox via
            WebAssembly.
          </p>
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-primary" />
            <span className="font-mono text-[11px] text-secondary">
              Zero Cloud Ingestion • WASM Engine Active
            </span>
          </div>
        </div>

        {FOOTER_LINK_GROUPS.map((group) => (
          <div key={group.title} className="flex flex-col gap-2">
            <span className="text-[13px] font-semibold text-foreground">
              {group.title}
            </span>
            {group.links.map((label) => (
              <Link
                key={label}
                href="#"
                className="text-xs text-secondary transition-colors hover:text-foreground"
              >
                {label}
              </Link>
            ))}
          </div>
        ))}
      </div>

      <div className="flex flex-col items-center justify-between gap-3 border-t pt-6 text-xs text-secondary md:flex-row">
        <span>© 2024 Killobyte Engine Inc. Uncompromising data sovereignty.</span>
        <div className="flex items-center gap-3">
          {LEGAL_LINKS.map((label) => (
            <Link
              key={label}
              href="#"
              className="transition-colors hover:text-foreground"
            >
              {label}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}
