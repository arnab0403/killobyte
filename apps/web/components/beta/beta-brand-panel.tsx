import Link from "next/link";
import { HardDrive } from "lucide-react";

const NEXT_STEPS = [
  { title: "Confirm your email", description: "Fill in the form and enter the 6-digit code we email you." },
  { title: "Hear back from us", description: "Within 2 to 24 hours we email your beta access details and how to get started." },
  { title: "Shape Killobyte", description: "Try new features early and, if you like, help build them." },
];

// Introduces the beta beside the sign-up form, on the same dark stage used by the sign-in page.
export function BetaBrandPanel() {
  return (
    <div className="relative hidden flex-col justify-between overflow-hidden bg-neutral bg-[radial-gradient(ellipse_at_18%_45%,color-mix(in_srgb,var(--accent)_30%,transparent),transparent_70%)] p-12 text-white lg:flex">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.12)_1px,transparent_1px)] bg-size-[24px_24px]" />

      <Link href="/" className="relative flex w-fit items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
        <span className="flex size-8 items-center justify-center rounded-lg bg-white text-primary">
          <HardDrive className="size-4" />
        </span>
        <span className="text-lg font-semibold tracking-tight">Killobyte</span>
      </Link>

      <div className="relative flex max-w-md flex-1 flex-col justify-center gap-10">
        <div className="flex flex-col gap-3">
          <span className="font-mono text-[11px] uppercase tracking-wider text-white/60">Killobyte beta</span>
          <h2 className="text-4xl font-semibold leading-tight tracking-tight text-white">
            Help shape a calmer way to shrink your photos.
          </h2>
          <p className="text-sm leading-6 text-white/75">
            Beta users try new features first and tell us what to build next. Contributors help build it.
          </p>
        </div>

        <ol className="flex flex-col gap-5">
          {NEXT_STEPS.map((step, index) => (
            <li key={step.title} className="flex gap-4">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 font-mono text-xs font-bold text-white">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-semibold text-white">{step.title}</span>
                <span className="text-[13px] leading-5 text-white/65">{step.description}</span>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <p className="relative font-mono text-[11px] text-white/50">No spam. We only email you about the beta.</p>
    </div>
  );
}
