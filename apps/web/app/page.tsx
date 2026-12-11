import { BetaInviteSection } from "@/components/landing/beta-invite-section";
import { HeroSection } from "@/components/landing/hero-section";
import { HowItWorksSection } from "@/components/landing/how-it-works-section";
import { PrivacyPromiseSection } from "@/components/landing/privacy-promise-section";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";

// Presents the full-height upload stage on a fully dark page, then scrolls through how it works, privacy promises, and the beta invite.
export default function Home() {
  return (
    <div className="w-full bg-neutral">
      <SiteHeader />
      <main className="w-full bg-neutral">
        <HeroSection />
        <HowItWorksSection />
        <PrivacyPromiseSection />
        <BetaInviteSection />
      </main>
      <SiteFooter />
    </div>
  );
}
