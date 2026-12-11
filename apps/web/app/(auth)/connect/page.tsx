import type { Metadata } from "next";
import { AuthBrandPanel } from "@/components/auth/auth-brand-panel";
import { ConnectCard } from "@/components/auth/connect-card";

export const metadata: Metadata = {
  title: "Sign in — Killobyte",
};

// Displays the Google sign-in screen alongside an introduction to Killobyte, without the workspace sidebar.
export default function ConnectPage() {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-2">
      <AuthBrandPanel />
      <ConnectCard />
    </div>
  );
}
