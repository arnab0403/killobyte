"use client";

import { useEffect, useState } from "react";

// Counts down the seconds before a new code may be requested, so visitors see when "Resend" unlocks.
export function useResendCountdown(initialSeconds: number) {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);

  // Ticks once a second until the wait is over.
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setTimeout(() => setSecondsLeft((current) => current - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft]);

  return { secondsLeft, restartCountdown: setSecondsLeft };
}
