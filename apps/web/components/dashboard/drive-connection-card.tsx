"use client";

import { HardDrive } from "lucide-react";
import { AnimatedButton, AnimatedLink } from "@/components/motion/animated-action";
import { connectGoogleDrive } from "@/lib/api/auth";
import type { CurrentSession } from "@/lib/api/server-session";

// Guides a signed-in user to connect Drive or open their connected gallery.
export function DriveConnectionCard({ status }: { status: CurrentSession["drive"]["status"] }) {
  const connected = status === "connected";
  const content = {
    connected: {
      title: "Google Drive connected",
      description: "Browse your images and choose which ones to optimize.",
      actionLabel: "Browse images",
    },
    "not-connected": {
      title: "Connect Google Drive",
      description: "Allow Drive access to browse images and save optimized copies.",
      actionLabel: "Connect Drive",
    },
    expired: {
      title: "Reconnect Google Drive",
      description: "Restore Drive access to browse images and save optimized copies.",
      actionLabel: "Reconnect Drive",
    },
    limited: {
      title: "Reconnect Google Drive",
      description: "Allow saving optimized copies when you reconnect.",
      actionLabel: "Reconnect Drive",
    },
  }[status];

  return (
    <section className="flex flex-col gap-5 rounded-2xl border bg-background p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent/10 ui-accent-ink">
          <HardDrive className="size-5" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold">{content.title}</h2>
          <p className="text-sm">{content.description}</p>
        </div>
      </div>
      {connected ? (
        <AnimatedLink href="/gallery" className="shrink-0">{content.actionLabel}</AnimatedLink>
      ) : (
        <AnimatedButton onClick={connectGoogleDrive} className="shrink-0">{content.actionLabel}</AnimatedButton>
      )}
    </section>
  );
}
