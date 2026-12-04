import { HeroSection } from "@/components/landing/hero-section";
import { SiteHeader } from "@/components/landing/site-header";
import { IconRail } from "@/components/navigation/icon-rail";
import { RailSignInLink } from "@/components/navigation/icon-rail-nav";

// Presents the home upload workflow within a single viewport.
export default function Home() {
  return (
    <>
      <IconRail footer={<RailSignInLink />} />
      <div className="h-svh overflow-clip md:pl-20">
        <SiteHeader />
        <main className="h-full w-full bg-background">
          <HeroSection />
        </main>
      </div>
    </>
  );
}
