import Link from "next/link";
import { ArrowLeft, HardDrive } from "lucide-react";
import { RiseIn } from "@/components/motion/rise-in";
import { BetaSignupForm } from "./beta-signup-form";

// Frames the beta form with a way back home and a short explanation of what joining means.
export function BetaSignupPanel() {
  return (
    <div className="flex min-h-screen flex-col px-6 py-8 md:px-12">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-1.5 rounded-sm text-[13px] font-medium text-secondary transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none"
        >
          <ArrowLeft className="size-4" />
          Back to home
        </Link>
        <Link href="/" className="flex items-center gap-2 lg:hidden">
          <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <HardDrive className="size-3.5" />
          </span>
          <span className="font-semibold tracking-tight text-foreground">Killobyte</span>
        </Link>
      </div>

      <div className="flex flex-1 items-center justify-center py-10">
        <RiseIn className="flex w-full max-w-md flex-col gap-8">
          <div className="flex flex-col gap-2">
            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-[color-mix(in_srgb,var(--accent)_10%,white)] px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider ui-accent-ink">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
              Beta · Now open
            </span>
            <h1 className="mt-2 text-[32px] font-semibold leading-10 tracking-tight">Join the Killobyte beta</h1>
            <p className="text-[15px] leading-6">
              Try new features first and help decide what Killobyte builds next, as a user, a contributor, or both.
            </p>
          </div>

          <BetaSignupForm />
        </RiseIn>
      </div>
    </div>
  );
}
