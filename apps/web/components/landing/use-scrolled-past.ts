"use client";

import { useEffect, useState } from "react";

// Reports whether the page has scrolled beyond a distance, so fixed UI can adapt once the hero is left behind.
export function useScrolledPast(distanceInPixels: number) {
  const [hasScrolledPast, setHasScrolledPast] = useState(false);

  useEffect(() => {
    // Compares the current scroll position with the requested distance.
    function updateScrollState() {
      setHasScrolledPast(window.scrollY > distanceInPixels);
    }

    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    return () => window.removeEventListener("scroll", updateScrollState);
  }, [distanceInPixels]);

  return hasScrolledPast;
}
