import { AnimatedLink } from "@/components/motion/animated-action";
import { HardDrive } from "lucide-react";
import { RiseIn } from "@/components/motion/rise-in";

const REASSURANCES = [
  "No credit card required",
  "Choose which images to optimize",
  "Originals remain unchanged",
];

// Closing call to action that sends visitors to connect their Google Drive.
export function FinalCtaSection() {
  return (
    <section
      id="drive-connect"
      className="w-full border-t bg-surface px-6 py-16 md:px-[8%] md:py-28"
    >
      <RiseIn
        revealOnScroll
        className="mx-auto flex max-w-4xl flex-col items-center rounded-xl border border-tertiary bg-neutral bg-[radial-gradient(ellipse_at_50%_0%,color-mix(in_srgb,var(--accent)_30%,transparent),transparent_68%)] px-5 py-10 text-center shadow-xl sm:p-12 md:py-[4.5rem]"
      >
        <div className="mb-3 flex size-14 items-center justify-center rounded-full border border-tertiary bg-tertiary">
          <HardDrive className="size-7 text-white" />
        </div>
        <h2 className="max-w-xl text-[32px] leading-10 text-white">
          Ready to make smaller copies of your Drive images?
        </h2>
        <p className="mb-8 mt-1.5 max-w-lg text-[15px] leading-6 text-[var(--border-strong)]">
          Sign in with Google, connect your Drive, and choose images to optimize.
        </p>

        <AnimatedLink
          variant="secondary"
          href="/connect"
          className="px-5 shadow-md sm:px-8"
        >
          <HardDrive className="size-5" />
          <span>Get started with Google</span>
        </AnimatedLink>

        <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono text-[11px] text-[var(--border-strong)]">
          {REASSURANCES.map((text, index) => (
            <li key={text} className="flex items-center gap-3">
              {index > 0 && <span>•</span>}
              {text}
            </li>
          ))}
        </ul>
      </RiseIn>
    </section>
  );
}
