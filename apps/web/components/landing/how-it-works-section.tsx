import { LandingCard } from "./landing-card";
import { RiseIn } from "@/components/motion/rise-in";
import { SectionEyebrow } from "./section-eyebrow";
import {
  DARK_STAGE_ACCENT_INK_CLASSES,
  DARK_STAGE_BODY_CLASSES,
  DARK_STAGE_EYEBROW_CLASSES,
  DARK_STAGE_HEADING_CLASSES,
  DARK_STAGE_SECTION_CLASSES,
  DarkStageBackdrop,
} from "./dark-stage";

const WORKFLOW_STEPS = [
  {
    number: "01",
    title: "Sign in with Google",
    description: "Create your Killobyte account with your verified Google identity.",
  },
  {
    number: "02",
    title: "Connect your Drive",
    description: "Grant access to browse your images and save optimized copies to Drive.",
  },
  {
    number: "03",
    title: "Choose and optimize",
    description: "Select images in the gallery. We create smaller JPEG copies and keep the originals unchanged.",
  },
];

// Explains the actual sign-in, connection, and selected-image workflow on the dark stage.
export function HowItWorksSection() {
  return (
    <section id="how-it-works" className={`scroll-mt-20 ${DARK_STAGE_SECTION_CLASSES}`}>
      <DarkStageBackdrop glow="topRight" />
      <div className="relative mx-auto max-w-6xl">
        <RiseIn revealOnScroll className="mb-8">
          <SectionEyebrow className={`mb-1 ${DARK_STAGE_EYEBROW_CLASSES}`}>How it works</SectionEyebrow>
          <h2 className={`text-[32px] leading-10 ${DARK_STAGE_HEADING_CLASSES}`}>Three steps to smaller image copies</h2>
        </RiseIn>
        <div className="grid gap-3 md:grid-cols-3">
          {WORKFLOW_STEPS.map((step, index) => (
            <RiseIn key={step.number} revealOnScroll className="h-full" delaySeconds={index * 0.05}>
              <LandingCard tone="dark">
                <div className="flex flex-col gap-3">
                  <span className={`font-mono text-xs font-bold ${DARK_STAGE_ACCENT_INK_CLASSES}`}>{step.number}</span>
                  <h3 className={`text-lg ${DARK_STAGE_HEADING_CLASSES}`}>{step.title}</h3>
                  <p className={`text-sm leading-6 ${DARK_STAGE_BODY_CLASSES}`}>{step.description}</p>
                </div>
              </LandingCard>
            </RiseIn>
          ))}
        </div>
      </div>
    </section>
  );
}
