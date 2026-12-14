"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

const visibleDurationMs = 6000;

type DailyLimitToastProps = {
  isVisible: boolean;
  onDismiss: () => void;
};

// Tells a free visitor they have used today's 10 local compressions, then hides itself after a few seconds.
export function DailyLimitToast({ isVisible, onDismiss }: DailyLimitToastProps) {
  // Hides the toast automatically so it never stays over the page.
  useEffect(() => {
    if (!isVisible) return;
    const timer = window.setTimeout(onDismiss, visibleDurationMs);
    return () => window.clearTimeout(timer);
  }, [isVisible, onDismiss]);

  if (!isVisible) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-3">
      <div
        role="status"
        className="pointer-events-auto flex max-w-md items-start gap-3 rounded-xl border bg-background px-4 py-3 text-sm text-foreground shadow-xl"
      >
        <p>
          <span className="font-semibold">You&apos;ve compressed your 10 free images for today.</span>{" "}
          Please try again tomorrow.
        </p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="shrink-0 rounded-md p-0.5 text-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
    </div>
  );
}
