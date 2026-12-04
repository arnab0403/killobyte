"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatedButton } from "@/components/motion/animated-action";
import { endBrowserSession } from "@/lib/api/auth";

// Ends the current account session and returns the visitor to sign-in.
export function SignOutButton({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Keeps the user on this page if the backend cannot end the session.
  async function signOut() {
    setIsSigningOut(true);
    setError(null);
    try {
      await endBrowserSession();
      router.replace("/connect");
    } catch {
      setError("Could not sign out. Try again.");
      setIsSigningOut(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <AnimatedButton
        variant="secondary"
        onClick={signOut}
        disabled={isSigningOut}
        className={compact ? "min-h-8 px-2 text-xs" : "w-full"}
      >
        {isSigningOut ? "Signing out..." : "Sign out"}
      </AnimatedButton>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
