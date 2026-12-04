import { LANDING_GUTTER_CLASSES } from "./landing-layout";
import { HeroFloatingTiles } from "./hero-floating-tiles";
import { HeroHeadline } from "./hero-headline";
import { HeroUploadCard } from "./hero-upload-card";
import "./hero-section.css";

// Places the upload workflow and product pitch on the home page's dark stage.
export function HeroSection() {
  return (
    <section className="relative h-full w-full overflow-hidden bg-neutral">
      <div aria-hidden="true" className="hero-stage-glow pointer-events-none absolute inset-0" />
      <HeroFloatingTiles />
      <div className={`home-stage-content relative z-10 grid h-full min-h-0 items-center gap-10 pb-8 pt-20 lg:grid-cols-[22rem_1fr] ${LANDING_GUTTER_CLASSES}`}>
        <div className="order-2 mx-auto w-full max-w-[22rem] lg:order-1 lg:mx-0"><HeroUploadCard /></div>
        <div className="order-1 lg:order-2"><HeroHeadline /></div>
      </div>
    </section>
  );
}
