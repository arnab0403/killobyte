import { Images, ListChecks, ShieldCheck } from "lucide-react";
import { LandingCard } from "./landing-card";
import { RiseIn } from "@/components/motion/rise-in";
import { SectionEyebrow } from "./section-eyebrow";

const FEATURES = [
  {
    icon: Images,
    title: "Browse your images",
    description: "Review the images in your Google Drive and select the ones you want to optimize.",
  },
  {
    icon: ShieldCheck,
    title: "Keep the originals",
    description: "Optimized JPEG copies are saved to a managed Drive folder. Your source images stay in place.",
  },
  {
    icon: ListChecks,
    title: "See real results",
    description: "View the size of each successful copy and your account's cumulative totals.",
  },
];

// Highlights capabilities that are supported by the current Drive workflow.
export function FeatureGridSection() {
  return (
    <section className="w-full bg-background px-6 py-16 md:px-[8%] md:py-28">
      <div className="mx-auto max-w-6xl">
        <RiseIn revealOnScroll className="mb-10 text-center">
          <SectionEyebrow className="mb-1">What you can do</SectionEyebrow>
          <h2 className="text-[32px] leading-10">Choose images and track the outcome</h2>
        </RiseIn>
        <div className="grid gap-3 md:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, description }, index) => (
            <RiseIn key={title} revealOnScroll className="h-full" delaySeconds={index * 0.05}>
              <LandingCard>
                <div className="flex flex-col gap-3">
                  <Icon aria-hidden="true" className="size-6 ui-accent-ink" />
                  <h3 className="text-lg">{title}</h3>
                  <p className="text-sm leading-6">{description}</p>
                </div>
              </LandingCard>
            </RiseIn>
          ))}
        </div>
      </div>
    </section>
  );
}
