import Link from "next/link";
import { AnimatedLink } from "@/components/motion/animated-action";
import { HardDrive } from "lucide-react";
import { LANDING_GUTTER_CLASSES } from "./landing-layout";

// Brand mark and wordmark shown at the left of the header and in the footer.
export function BrandLogo({ size = "md" }: { size?: "md" | "sm" }) {
  const isSmall = size === "sm";

  return (
    <Link href="/" className="flex items-center gap-2">
      <span
        className={`flex items-center justify-center rounded-lg bg-primary text-primary-foreground ${
          isSmall ? "size-6" : "size-8"
        }`}
      >
        <HardDrive className={isSmall ? "size-3.5" : "size-4"} />
      </span>
      <span className="text-lg font-semibold tracking-tight text-foreground">
        Killobyte
      </span>
    </Link>
  );
}

// Fixed top navigation with product links, sign-in, and the main Drive call to action.
export function SiteHeader() {
  return (
    <header className="fixed left-0 right-0 top-0 z-50 border-b bg-background/80 backdrop-blur-xl md:left-22">
      <div className={`flex h-16 w-full items-center justify-between ${LANDING_GUTTER_CLASSES}`}>
        <div className="flex items-center gap-6">
          <BrandLogo />
          <nav className="hidden items-center gap-6 text-sm md:flex">
            <Link href="/" className="font-semibold text-foreground">
              Product
            </Link>
            <Link
              href="/#how-it-works"
              className="font-medium text-secondary transition-colors hover:text-foreground"
            >
              How it works
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/connect"
            className="px-2 py-1 text-sm font-medium text-secondary transition-colors hover:text-foreground"
          >
            Sign in
          </Link>
          <AnimatedLink
            href="/connect"
            className="hidden min-h-9 px-3 py-2 sm:inline-flex"
          >
            Get started
          </AnimatedLink>
        </div>
      </div>
    </header>
  );
}
