import type { Metadata } from "next";
import { BetaBrandPanel } from "@/components/beta/beta-brand-panel";
import { BetaSignupPanel } from "@/components/beta/beta-signup-panel";

export const metadata: Metadata = {
  title: "Join the beta — Killobyte",
  description: "Sign up to try new Killobyte features first, or to help build them as a contributor.",
};

// Lets visitors sign up for the beta, beside an introduction to what beta users and contributors get, without the workspace sidebar.
export default function BetaPage() {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-2">
      <BetaBrandPanel />
      <BetaSignupPanel />
    </div>
  );
}
