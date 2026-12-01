import { AnimatedLink } from "@/components/motion/animated-action";
import { Cpu, FileUp, HardDrive, Lock, ShieldCheck } from "lucide-react";
import * as motion from "motion/react-client";
import { FidelityComparisonDemo } from "./fidelity-comparison-demo";

const TRUST_SIGNALS = [
  { icon: Lock, label: "Client-Side Sandbox" },
  { icon: Cpu, label: "WebAssembly 4.8x Speed" },
  { icon: ShieldCheck, label: "Google Drive REST Scoped" },
];

const INTRO_ENTRANCE = {
  initial: { opacity: 0, y: 18, filter: "blur(6px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
};

const INTRO_TRANSITION = { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const };
const REDUCED_MOTION_CLASSES = "motion-reduce:transform-none! motion-reduce:opacity-100! motion-reduce:filter-none!";
const FOCUS_REVEAL_CLASSES = "focus-within:transform-none! focus-within:opacity-100! focus-within:filter-none!";

// Top-of-page pitch that fills the first screen, followed by the live fidelity demo.
export function HeroSection() {
  return (
    <section className="relative w-full overflow-hidden bg-background px-5 pb-20 md:px-[8%] md:pb-28">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(var(--border)_1px,transparent_1px)] opacity-40 [background-size:24px_24px]" />

      <div className="pointer-events-none absolute inset-x-0 top-0 h-[580px] bg-[radial-gradient(ellipse_at_50%_10%,color-mix(in_srgb,var(--accent)_11%,transparent),transparent_67%)]" />

      <div className="relative mx-auto flex max-w-6xl flex-col items-center text-center">
        <HeroIntro />
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.08 }}
          transition={{ duration: 0.4, ease: INTRO_TRANSITION.ease }}
          className={`w-full ${REDUCED_MOTION_CLASSES} ${FOCUS_REVEAL_CLASSES}`}
        >
          <FidelityComparisonDemo />
        </motion.div>
      </div>
    </section>
  );
}

// Reveals the badge, headline, supporting copy, and actions in sequence on page load.
function HeroIntro() {
  return (
    <div className="flex min-h-[calc(100vh-var(--spacing)*35)] flex-col items-center justify-center py-8 text-center">
      <motion.div
        {...INTRO_ENTRANCE}
        transition={INTRO_TRANSITION}
        className={`mb-6 inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/5 px-3 py-1.5 text-xs font-medium shadow-sm ${REDUCED_MOTION_CLASSES}`}
      >
        <span className="size-2 shrink-0 rounded-full bg-accent" />
        <span className="font-semibold text-foreground">
          Private Drive Compactor
        </span>
        <span className="text-secondary">— Client-Side WASM execution</span>
      </motion.div>

      <motion.h1
        {...INTRO_ENTRANCE}
        transition={{ ...INTRO_TRANSITION, delay: 0.08 }}
        className={`max-w-4xl text-balance text-[clamp(2.5rem,6.2vw,5rem)] font-semibold leading-[1.06] tracking-[-0.05em] ${REDUCED_MOTION_CLASSES}`}
      >
        Free up your Google Drive storage{" "}
        <span className="ui-accent-ink">without losing your memories.</span>
      </motion.h1>
      <motion.p
        {...INTRO_ENTRANCE}
        transition={{ ...INTRO_TRANSITION, delay: 0.18 }}
        className={`mt-4 text-base leading-7 text-secondary md:text-xl ${REDUCED_MOTION_CLASSES}`}
      >
        Your photos. Smaller sizes. More space.
      </motion.p>

      <motion.div
        {...INTRO_ENTRANCE}
        transition={{ ...INTRO_TRANSITION, delay: 0.28 }}
        className={`mt-8 flex flex-col items-center gap-3 sm:flex-row ${REDUCED_MOTION_CLASSES} ${FOCUS_REVEAL_CLASSES}`}
      >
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
      </motion.div>

      <motion.ul
        {...INTRO_ENTRANCE}
        transition={{ ...INTRO_TRANSITION, delay: 0.36 }}
        className={`mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-secondary ${REDUCED_MOTION_CLASSES}`}
      >
        {TRUST_SIGNALS.map(({ icon: Icon, label }) => (
          <li key={label} className="flex items-center gap-1">
            <span className="inline-flex size-6 items-center justify-center rounded-full bg-accent/10 ui-accent-ink">
              <Icon className="size-3.5" />
            </span>
            {label}
          </li>
        ))}
      </motion.ul>
    </div>
  );
}
