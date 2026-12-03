import { HardDrive } from "lucide-react";
import { AnimatedLink } from "@/components/motion/animated-action";

// Guides a signed-in user to connect Drive or open their connected gallery.
export function DriveConnectionCard({ connected }: { connected: boolean }) {
  return (
    <section className="flex flex-col gap-5 rounded-2xl border bg-background p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent/10 ui-accent-ink">
          <HardDrive className="size-5" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold">{connected ? "Google Drive connected" : "Connect Google Drive"}</h2>
          <p className="text-sm">
            {connected
              ? "Browse your images and choose which ones to optimize."
              : "Allow Drive access to browse images and save optimized copies."}
          </p>
        </div>
      </div>
      <AnimatedLink href={connected ? "/gallery" : "/api/auth/google/drive"} className="shrink-0">
        {connected ? "Browse images" : "Connect Drive"}
      </AnimatedLink>
    </section>
  );
}
