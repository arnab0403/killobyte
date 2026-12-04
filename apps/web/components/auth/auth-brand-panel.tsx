import Link from "next/link";
import { HardDrive } from "lucide-react";

// Introduces Killobyte's purpose alongside the Google sign-in form.
export function AuthBrandPanel() {
  return (
    <div className="relative hidden flex-col justify-between overflow-hidden bg-neutral bg-[radial-gradient(ellipse_at_18%_45%,color-mix(in_srgb,var(--accent)_30%,transparent),transparent_70%)] p-12 text-white lg:flex">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.12)_1px,transparent_1px)] [background-size:24px_24px]" />

      <Link href="/" className="relative flex items-center gap-2">
        <span className="flex size-8 items-center justify-center rounded-lg bg-white text-primary">
          <HardDrive className="size-4" />
        </span>
        <span className="text-lg font-semibold tracking-tight">Killobyte</span>
      </Link>

      <div className="relative flex max-w-md flex-1 flex-col justify-center gap-3">
        <h2 className="text-4xl font-semibold leading-tight tracking-tight text-white">
          Make smaller copies of your photos.
        </h2>
        <p className="text-sm leading-6 text-white/75">
          Sign in first, then choose images from your Google Drive.
        </p>
      </div>
    </div>
  );
}
