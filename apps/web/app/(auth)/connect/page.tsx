import type { Metadata } from "next";
import { AuthBrandPanel } from "@/components/auth/auth-brand-panel";
import { ConnectCard } from "@/components/auth/connect-card";
import { IconRail } from "@/components/navigation/icon-rail";
import { RailSignInLink } from "@/components/navigation/icon-rail-nav";

export const metadata: Metadata = {
  title: "Sign in — Killobyte",
};

// Displays the Google sign-in screen alongside an introduction to Killobyte.
export default function ConnectPage() {
  return (
    <>
      <IconRail footer={<RailSignInLink />} />
      <div className="md:pl-20">
        <div className="grid min-h-screen bg-background lg:grid-cols-2">
          <AuthBrandPanel />
          <ConnectCard />
        </div>
      </div>
    </>
  );
}
