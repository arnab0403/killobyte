import Link from "next/link";
import { ArrowLeft, ArrowRight, HardDrive } from "lucide-react";
import { RiseIn } from "@/components/motion/rise-in";
import { GoogleSignIn } from "./google-sign-in";
import { PermissionList } from "./permission-list";
import { AnimatedLink } from "@/components/motion/animated-action";

// Explains the sign-in step and links back to the local compression preview.
export function ConnectCard() {
  return (
    <div className="flex min-h-screen flex-col px-6 py-8 md:px-12">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-1.5 text-[13px] font-medium text-secondary transition-colors hover:text-foreground"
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
        <RiseIn className="flex w-full max-w-md flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-[32px] font-semibold leading-10 tracking-tight">
              Sign in to Killobyte
            </h1>
            <p className="text-[15px] leading-6">
              Continue with your Google account to open your Killobyte workspace.
            </p>
          </div>

          <GoogleSignIn />
          <PermissionList />

          <div className="flex items-center gap-3 text-xs text-secondary">
            <span className="h-px flex-1 bg-border" />
            or
            <span className="h-px flex-1 bg-border" />
          </div>

          <AnimatedLink
            href="/#drag-drop-zone"
            variant="secondary"
            className="group w-full text-center"
          >
            Explore the local compression preview
            <ArrowRight className="size-4 shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
          </AnimatedLink>
        </RiseIn>
      </div>
    </div>
  );
}
