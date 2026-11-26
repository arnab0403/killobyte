import { LandingCard } from "./landing-card";
import { RiseIn } from "@/components/motion/rise-in";
import { SectionEyebrow } from "./section-eyebrow";

const TESTIMONIALS = [
  {
    quote:
      "I hit the 2TB Google One ceiling twice this year. Killobyte dropped my historical raw archives down to 420GB without losing a single trace of sharpness or EXIF date tagging. It ran right in Chrome.",
    initials: "MS",
    name: "Marcus Sterling",
    role: "Architectural Photographer",
  },
  {
    quote:
      "From an info-sec standpoint, client-side WebAssembly is the only acceptable architecture for personal photos. Knowing my family pictures never traverse an opaque SaaS server is non-negotiable.",
    initials: "EL",
    name: "Elena Lindqvist",
    role: "Privacy Researcher, ZeroLog",
  },
  {
    quote:
      "Reclaimed 680GB on our shared company Drive folder in under 40 minutes. The pre-flight simulator was accurate down to the megabyte. Simply an exceptional engineering utility.",
    initials: "DK",
    name: "Devon Kuan",
    role: "Head of Studio Operations",
  },
];

// Customer quotes that build trust with photographers and privacy-minded users.
export function TestimonialsSection() {
  return (
    <section className="w-full bg-background px-6 py-16 md:px-[8%] md:py-28">
      <div className="mx-auto max-w-6xl">
        <RiseIn revealOnScroll className="mb-8 text-center">
          <SectionEyebrow>Zero-Compromise Trust</SectionEyebrow>
          <h2 className="mt-1 text-[32px] leading-10">
            Endorsed by privacy architects &amp; photographers
          </h2>
        </RiseIn>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {TESTIMONIALS.map((testimonial, index) => (
            <RiseIn
              key={testimonial.name}
              revealOnScroll
              className="h-full"
              delaySeconds={index * 0.12}
            >
            <LandingCard>
              <p className="text-[13px] leading-relaxed text-foreground">
                “{testimonial.quote}”
              </p>
              <div className="mt-6 flex items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-full border border-accent/15 bg-accent/10 text-[13px] font-semibold ui-accent-ink">
                  {testimonial.initials}
                </div>
                <div>
                  <span className="block text-[13px] font-semibold text-foreground">
                    {testimonial.name}
                  </span>
                  <span className="font-mono text-[11px] text-secondary">
                    {testimonial.role}
                  </span>
                </div>
              </div>
            </LandingCard>
            </RiseIn>
          ))}
        </div>
      </div>
    </section>
  );
}
