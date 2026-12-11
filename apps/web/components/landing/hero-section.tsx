import { ChevronDown } from "lucide-react";
import { DARK_STAGE_HERO_FADE_CLASSES } from "./dark-stage";
import { LANDING_GUTTER_CLASSES } from "./landing-layout";
import { HeroFloatingTiles } from "./hero-floating-tiles";
import { HeroHeadline } from "./hero-headline";
import { HeroUploadCard } from "./hero-upload-card";
import "./hero-section.css";

// Invites visitors to scroll from the hero into the sections that explain the product.
function HeroScrollCue() {
  return (
    <a
      href="#how-it-works"
      className="hero-scroll-cue absolute bottom-3 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-1 rounded-lg px-2 py-1 font-mono text-[11px] uppercase tracking-wider text-[var(--border-strong)] transition-colors hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none sm:flex"
    >
      Scroll to explore
      <ChevronDown aria-hidden="true" className="size-4 motion-safe:animate-bounce" />
    </a>
  );
}

// Places the upload workflow and product pitch on the home page's full-height dark stage, fading into the sections below.
export function HeroSection() {
  return (
    <section className="relative h-svh w-full overflow-hidden bg-neutral">
      <div aria-hidden="true" className="hero-stage-glow pointer-events-none absolute inset-0" />
      <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${DARK_STAGE_HERO_FADE_CLASSES}`} />
      <HeroFloatingTiles />
      <div className={`home-stage-content relative z-10 grid h-full min-h-0 items-center gap-10 pb-8 pt-20 lg:grid-cols-[22rem_1fr] ${LANDING_GUTTER_CLASSES}`}>
        <div className="order-2 mx-auto w-full max-w-[22rem] lg:order-1 lg:mx-0"><HeroUploadCard /></div>
        <div className="order-1 lg:order-2"><HeroHeadline /></div>
      </div>
      <HeroScrollCue />
    </section>
  );
}
