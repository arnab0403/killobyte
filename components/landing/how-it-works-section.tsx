import { LandingCard } from "./landing-card";
import { RiseIn } from "@/components/motion/rise-in";
import { SectionEyebrow } from "./section-eyebrow";

const ARCHITECTURE_STEPS = [
  {
    number: "01",
    title: "Direct Google Drive Sync",
    description:
      "Securely authenticate via official Google OAuth with strictly read/write granular scopes for requested directories only. No blanket access.",
    detail: "drive.file (per-file permissions)",
  },
  {
    number: "02",
    title: "In-Browser WASM Engine",
    description:
      "Raw bytes stream directly into client RAM. High-performance WebAssembly executes libvips, MozJPEG, and AVIF encoding entirely in your CPU/GPU cores.",
    detail: "0 bytes egress to third-party clouds",
  },
  {
    number: "03",
    title: "Safe Atomic Replace & Backup",
    description:
      "Preserves camera EXIF dates, GPS coordinates, and color profiles. Files overwrite only after verification checksum passes, with optional auto-backup vault.",
    detail: "Atomic SHA-256 integrity verification",
  },
];

// Explains the three-step zero-knowledge architecture that keeps media on the device.
export function HowItWorksSection() {
  return (
    <section className="w-full border-y bg-surface px-6 py-24 md:px-[20%] md:py-40">
      <div className="mx-auto max-w-6xl">
        <RiseIn
          revealOnScroll
          className="flex flex-col justify-between gap-4 pb-8 md:flex-row md:items-end"
        >
          <div>
            <SectionEyebrow className="mb-1">Zero-Knowledge Sandbox</SectionEyebrow>
            <h2 className="text-[32px] leading-10">
              How Killobyte works without touching your privacy
            </h2>
          </div>
          <p className="max-w-md text-[13px] leading-5">
            Traditional compression services ingest your personal media into
            external servers. Killobyte runs entirely inside your browser via
            compiled C++ and Rust engines.
          </p>
        </RiseIn>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {ARCHITECTURE_STEPS.map((step, index) => (
            <RiseIn key={step.number} revealOnScroll className="h-full" delaySeconds={index * 0.12}>
            <LandingCard>
              <div>
                <div className="mb-3 flex size-10 items-center justify-center rounded-lg border bg-surface-muted font-mono text-[11px] font-bold text-foreground">
                  {step.number}
                </div>
                <h3 className="mb-1 text-lg">{step.title}</h3>
                <p className="mb-3 text-[13px] leading-5">{step.description}</p>
              </div>
              <code className="rounded border bg-surface p-2 font-mono text-[11px] text-secondary">
                {step.detail}
              </code>
            </LandingCard>
            </RiseIn>
          ))}
        </div>
      </div>
    </section>
  );
}
