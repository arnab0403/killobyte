import Link from "next/link";
import { HardDrive } from "lucide-react";
import { RiseIn } from "@/components/motion/rise-in";

const REASSURANCES = [
  "No credit card required",
  "Safe read/write permissions",
  "Cancel anytime",
];

// Closing call to action that sends visitors to connect their Google Drive.
export function FinalCtaSection() {
  return (
    <section
      id="drive-connect"
      className="w-full border-t bg-surface px-6 py-24 md:px-[20%] md:py-44"
    >
      <RiseIn
        revealOnScroll
        className="mx-auto flex max-w-4xl flex-col items-center rounded-xl border border-tertiary bg-neutral p-12 text-center shadow-xl md:py-[4.5rem]"
      >
        <div className="mb-3 flex size-14 items-center justify-center rounded-full border border-tertiary bg-tertiary">
          <HardDrive className="size-7 text-white" />
        </div>
        <h2 className="max-w-xl text-[32px] leading-10 text-white">
          Ready to reclaim up to 80% of your Google Drive space?
        </h2>
        <p className="mb-8 mt-1.5 max-w-lg text-[15px] leading-6 text-[var(--border-strong)]">
          Connect securely, analyze potential savings in real-time, and compress
          locally with zero data transfer to our servers.
        </p>

        <Link
          href="/connect"
          className="inline-flex items-center gap-2 rounded-lg bg-background px-8 py-2 text-[15px] font-semibold text-primary shadow-md transition-colors hover:bg-surface-muted"
        >
          <HardDrive className="size-5" />
          <span>Connect Google Drive Now</span>
        </Link>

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
