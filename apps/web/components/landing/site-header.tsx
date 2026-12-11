import Link from "next/link";
import { AnimatedLink } from "@/components/motion/animated-action";
import { HardDrive } from "lucide-react";
import { SiteHeaderFrame } from "./site-header-frame";

// Brand mark and wordmark shown at the left of the header and in the footer.
export function BrandLogo({ size = "md", tone = "light" }: { size?: "md" | "sm"; tone?: "light" | "dark" }) {
  const isSmall = size === "sm";

  return (
    <Link href="/" aria-label="Killobyte home" className="flex items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
      <span
        className={`flex items-center justify-center rounded-lg bg-primary text-primary-foreground ${
          isSmall ? "size-6" : "size-8"
        }`}
      >
        <HardDrive className={isSmall ? "size-3.5" : "size-4"} />
      </span>
      <span className={`text-lg font-semibold tracking-tight ${tone === "dark" ? "text-primary-foreground" : "text-foreground"}`}>
        Killobyte
      </span>
    </Link>
  );
}

const HEADER_LINK_CLASSES = "text-sm font-medium text-foreground hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const HOME_NAVIGATION_LINKS = [
  { href: "/#how-it-works", label: "How it works", visibilityClasses: "" },
  { href: "/#privacy", label: "Privacy", visibilityClasses: "hidden lg:inline" },
  { href: "/gallery", label: "Gallery", visibilityClasses: "" },
  { href: "/dashboard", label: "Dashboard", visibilityClasses: "" },
  { href: "/payments", label: "Payments", visibilityClasses: "" },
];

// Keeps product links and sign-in actions visible above the dark home stage and the sections below it.
export function SiteHeader() {
  return (
    <SiteHeaderFrame>
      <div className="flex h-20 w-full items-center justify-between gap-3 px-4 md:px-5 lg:px-8 xl:px-12">
        <BrandLogo tone="dark" />
        <div className="flex items-center gap-2 lg:gap-3">
          <nav aria-label="Home navigation" className="hidden h-12 items-center gap-3 rounded-xl bg-background px-4 shadow-sm md:flex lg:gap-4">
            {HOME_NAVIGATION_LINKS.map((link) => (
              <Link key={link.href} href={link.href} className={`${HEADER_LINK_CLASSES} ${link.visibilityClasses}`}>{link.label}</Link>
            ))}
            <Link href="/beta" className={`${HEADER_LINK_CLASSES} inline-flex items-center gap-1.5`}>
              <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
              Beta
            </Link>
          </nav>
          <div className="flex h-12 items-center gap-3 rounded-xl bg-background px-3 shadow-sm sm:px-4 lg:gap-4">
            <Link href="/connect" className={HEADER_LINK_CLASSES}>Sign in</Link>
            <AnimatedLink href="/connect" className="hidden min-h-8 whitespace-nowrap px-2.5 text-xs sm:inline-flex sm:px-3 sm:text-sm">Get started</AnimatedLink>
          </div>
        </div>
      </div>
    </SiteHeaderFrame>
  );
}
