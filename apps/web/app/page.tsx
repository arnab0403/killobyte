import { FeatureGridSection } from "@/components/landing/feature-grid-section";
import { FinalCtaSection } from "@/components/landing/final-cta-section";
import { HeroSection } from "@/components/landing/hero-section";
import { HowItWorksSection } from "@/components/landing/how-it-works-section";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";
import { IconRail } from "@/components/navigation/icon-rail";
import { RailSignInLink } from "@/components/navigation/icon-rail-nav";

// Marketing landing page served at "/", composed from the landing sections.
export default function Home() {
  return (
    <>
      <IconRail footer={<RailSignInLink />} />
      <div className="md:pl-22">
        <SiteHeader />
        <main className="w-full bg-background">
          <HeroSection />
          <HowItWorksSection />
          <FeatureGridSection />
          <FinalCtaSection />
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
