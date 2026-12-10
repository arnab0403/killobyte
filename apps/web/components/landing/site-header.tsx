import Link from "next/link";
import { AnimatedLink } from "@/components/motion/animated-action";
import { HardDrive } from "lucide-react";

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

// Keeps product links and sign-in actions visible above the dark home stage.
export function SiteHeader() {
  return (
    <header className="fixed left-0 right-0 top-0 z-40 md:left-20">
      <div className="flex h-20 w-full items-center justify-between gap-3 px-4 md:px-5 lg:px-8 xl:px-12">
        <BrandLogo tone="dark" />
        <div className="flex items-center gap-2 lg:gap-3">
          <nav aria-label="Home navigation" className="hidden h-12 items-center gap-3 rounded-xl bg-background px-4 shadow-sm md:flex lg:gap-4">
            <Link href="/#how-it-works" className="text-sm font-medium text-foreground hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">How it works</Link>
            <Link href="/gallery" className="text-sm font-medium text-foreground hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">Gallery</Link>
            <Link href="/dashboard" className="text-sm font-medium text-foreground hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">Dashboard</Link>
            <Link href="/payments" className="text-sm font-medium text-foreground hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">Payments</Link>
          </nav>
          <div className="flex h-12 items-center gap-3 rounded-xl bg-background px-3 shadow-sm sm:px-4 lg:gap-4">
            <Link href="/connect" className="text-sm font-medium text-foreground hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">Sign in</Link>
            <AnimatedLink href="/connect" className="hidden min-h-8 whitespace-nowrap px-2.5 text-xs sm:inline-flex sm:px-3 sm:text-sm">Get started</AnimatedLink>
          </div>
        </div>
      </div>
    </header>
  );
}
