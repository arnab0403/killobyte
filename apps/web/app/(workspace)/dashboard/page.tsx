import type { Metadata } from "next";
import { IndexedMediaCard, StorageOverviewCard } from "@/components/dashboard/kpi-cards";
import { PrivacyAssuranceBanner } from "@/components/dashboard/privacy-assurance-banner";
import { QuickOptimizeCard } from "@/components/dashboard/quick-optimize-card";
import { StorageCompositionCard } from "@/components/dashboard/storage-composition-card";
import { WelcomeHeader } from "@/components/dashboard/welcome-header";

export const metadata: Metadata = {
  title: "Dashboard — Killobyte",
};

// Signed-in home screen: Drive storage status, savings potential, and the quick optimize action.
export default function DashboardPage() {
  return (
    <>
      <WelcomeHeader />
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <IndexedMediaCard />
        <StorageOverviewCard />
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <StorageCompositionCard />
        <QuickOptimizeCard />
      </div>
      <PrivacyAssuranceBanner />
    </>
  );
}
