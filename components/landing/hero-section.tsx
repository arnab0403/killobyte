import Link from "next/link";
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
    <section className="relative w-full overflow-hidden bg-background px-6 pb-44 md:px-[20%]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(var(--border)_1px,transparent_1px)] opacity-40 [background-size:24px_24px]" />

      <div className="relative mx-auto flex max-w-6xl flex-col items-center text-center">
        <HeroIntro />
        <RiseIn revealOnScroll>
          <FidelityComparisonDemo />
        </RiseIn>
      </div>
    </section>
  );
}

// Intro that fills the screen below the nav (4rem) and announcement bar (2rem), with the badge, headline, calls to action, and trust signals.
function HeroIntro() {
  return (
    <RiseIn className="flex min-h-[calc(100vh-6rem)] flex-col items-center justify-center text-center">
      <div className="mb-6 inline-flex items-center gap-2 rounded-full border bg-surface-muted px-3 py-1 text-xs font-medium shadow-sm">
        <span className="size-2 rounded-full bg-primary" />
        <span className="font-semibold text-foreground">
          Private Drive Compactor
        </span>
        <span className="text-secondary">— Client-Side WASM execution</span>
      </div>

      <h1 className="max-w-4xl text-6xl font-semibold leading-[1.05] tracking-tight md:text-[5rem] md:leading-[1.05]">
        Free up your Google Drive storage without losing your memories.
      </h1>
      <p className="mt-2 text-[22px] leading-7 text-secondary">
        Your photos. Smaller sizes. More space.
      </p>

      <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
        <Link href="/connect" className="ui-button group gap-2 px-6 py-3 shadow-md">
          <HardDrive className="size-5" />
          <span>Connect Google Drive</span>
          <span className="rounded bg-tertiary px-1.5 py-0.5 font-mono text-[11px] font-normal text-white/90 transition-colors group-hover:bg-secondary">
            Zero cloud uploads
          </span>
        </Link>
        <Link
          href="#drag-drop-zone"
          className="ui-button ui-button-secondary gap-2 bg-background px-6 py-3 shadow-sm"
        >
          <FileUp className="size-[18px] text-secondary" />
          <span>Compress Local Images (Drag &amp; Drop)</span>
        </Link>
      </div>

      <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 font-mono text-[11px] text-secondary">
        {TRUST_SIGNALS.map(({ icon: Icon, label }) => (
          <li key={label} className="flex items-center gap-1">
            <Icon className="size-4 text-foreground" />
            {label}
          </li>
        ))}
      </ul>
    </RiseIn>
  );
}
