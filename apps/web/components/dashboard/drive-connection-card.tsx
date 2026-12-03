import { HardDrive } from "lucide-react";
import { AnimatedLink } from "@/components/motion/animated-action";
import type { CurrentSession } from "@/lib/api/server-session";

// Guides a signed-in user to connect Drive or open their connected gallery.
export function DriveConnectionCard({ status }: { status: CurrentSession["drive"]["status"] }) {
  const connected = status === "connected";
  const needsReconnect = status === "expired" || status === "limited";

  return (
    <section className="flex flex-col gap-5 rounded-2xl border bg-background p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent/10 ui-accent-ink">
          <HardDrive className="size-5" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold">
            {connected ? "Google Drive connected" : needsReconnect ? "Reconnect Google Drive" : "Connect Google Drive"}
          </h2>
          <p className="text-sm">
            {connected
              ? "Browse your images and choose which ones to optimize."
              : needsReconnect
                ? "Restore Drive access to browse images and save optimized copies."
                : "Allow Drive access to browse images and save optimized copies."}
          </p>
        </div>
      </div>
      <AnimatedLink href={connected ? "/gallery" : "/api/auth/google/drive"} className="shrink-0">
        {connected ? "Browse images" : needsReconnect ? "Reconnect Drive" : "Connect Drive"}
      </AnimatedLink>
    </section>
  );
}
