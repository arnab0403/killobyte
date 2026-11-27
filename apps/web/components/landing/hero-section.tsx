import { AnimatedLink } from "@/components/motion/animated-action";
import { Cpu, FileUp, HardDrive, Lock, ShieldCheck } from "lucide-react";
import { FidelityComparisonDemo } from "./fidelity-comparison-demo";
import { RiseIn } from "@/components/motion/rise-in";

const TRUST_SIGNALS = [
  { icon: Lock, label: "Client-Side Sandbox" },
  { icon: Cpu, label: "WebAssembly 4.8x Speed" },
  { icon: ShieldCheck, label: "Google Drive REST Scoped" },
];

// Top-of-page pitch that fills the first screen, followed by the live fidelity demo.
export function HeroSection() {
  return (
    <section className="relative w-full overflow-hidden bg-background px-5 pb-20 md:px-[8%] md:pb-28">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(var(--border)_1px,transparent_1px)] opacity-40 [background-size:24px_24px]" />

      <div className="pointer-events-none absolute inset-x-0 top-0 h-[580px] bg-[radial-gradient(ellipse_at_50%_10%,color-mix(in_srgb,var(--accent)_11%,transparent),transparent_67%)]" />

      <div className="relative mx-auto flex max-w-6xl flex-col items-center text-center">
        <HeroIntro />
        <RiseIn revealOnScroll className="w-full">
          <FidelityComparisonDemo />
        </RiseIn>
      </div>
    </section>
  );
}

// Centers the landing pitch in the viewport height left by the fixed navbar and animates it as one group.
function HeroIntro() {
  return (
    <RiseIn
      riseFromViewportBottom
      className="flex min-h-[calc(100vh-var(--spacing)*16)] flex-col items-center justify-center py-8 text-center"
    >
      <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/5 px-3 py-1.5 text-xs font-medium shadow-sm">
        <span className="size-2 shrink-0 rounded-full bg-accent" />
        <span className="font-semibold text-foreground">
          Private Drive Compactor
        </span>
        <span className="text-secondary">— Client-Side WASM execution</span>
      </div>

      <h1 className="max-w-4xl text-balance text-[clamp(2.5rem,6.2vw,5rem)] font-semibold leading-[1.06] tracking-[-0.05em]">
        Free up your Google Drive storage{" "}
        <span className="ui-accent-ink">without losing your memories.</span>
      </h1>
      <p className="mt-4 text-base leading-7 md:text-xl text-secondary">
        Your photos. Smaller sizes. More space.
      </p>

      <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
        <AnimatedLink href="/connect" className="group min-h-11 px-4 sm:px-5">
          <HardDrive className="size-5" />
          <span>Connect Google Drive</span>
          <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-normal text-white sm:text-[11px]">
            Zero cloud uploads
          </span>
        </AnimatedLink>
        <AnimatedLink
          href="#drag-drop-zone"
          variant="secondary"
          className="min-h-11 px-4 sm:px-5"
        >
          <FileUp className="size-[18px] text-secondary" />
          <span>Compress Local Images (Drag &amp; Drop)</span>
        </AnimatedLink>
      </div>

      <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-secondary">
        {TRUST_SIGNALS.map(({ icon: Icon, label }) => (
          <li key={label} className="flex items-center gap-1">
            <span className="inline-flex size-6 items-center justify-center rounded-full bg-accent/10 ui-accent-ink">
              <Icon className="size-3.5" />
            </span>
            {label}
          </li>
        ))}
      </ul>
    </RiseIn>
  );
}
