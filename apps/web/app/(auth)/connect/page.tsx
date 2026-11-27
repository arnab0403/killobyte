import type { Metadata } from "next";
import { AuthBrandPanel } from "@/components/auth/auth-brand-panel";
import { ConnectCard } from "@/components/auth/connect-card";

export const metadata: Metadata = {
  title: "Connect Google Drive — Killobyte",
};

// Sign-in and Connect Google Drive page: brand panel on the left, Google sign-in on the right.
export default function ConnectPage() {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-2">
      <AuthBrandPanel />
      <ConnectCard />
    </div>
  );
}
