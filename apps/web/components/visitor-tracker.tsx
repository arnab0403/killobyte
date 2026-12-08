"use client";

import { useEffect } from "react";
import { recordWebsiteVisit } from "@/lib/api/visitor";

// Registers a browser visitor from any page in the site's unique-IP collection.
export function VisitorTracker() {
  // Sends one visit for this mounted page without blocking rendering.
  useEffect(() => {
    void recordWebsiteVisit().catch(() => undefined);
  }, []);

  return null;
}
