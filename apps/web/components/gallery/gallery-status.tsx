import type { ReactNode } from "react";
import { AlertCircle, HardDrive, RefreshCw } from "lucide-react";
import { AnimatedButton } from "@/components/motion/animated-action";
import { Shimmer } from "@/components/ui/shimmer";
import { connectGoogleDrive } from "@/lib/api/auth";
import { GalleryImageGrid } from "./gallery-image-grid";

const imagePlaceholders = ["first", "second", "third", "fourth", "fifth", "sixth"];

type StatusPanelProps = {
  icon: ReactNode;
  title: string;
  description: string;
  children?: ReactNode;
};

// Centered message used while the gallery has no images to show.
function StatusPanel({ icon, title, description, children }: StatusPanelProps) {
  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col items-center gap-5 rounded-2xl border bg-surface/45 px-6 py-14 text-center">
      <span aria-hidden="true" className="flex size-14 items-center justify-center rounded-2xl border bg-background">
        {icon}
      </span>
      <div>
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="mt-2 text-sm leading-6">{description}</p>
      </div>
      {children}
    </section>
  );
}

// Shows the thumbnail layout while the first Drive page is on its way.
export function GalleryLoading() {
  return (
    <div className="flex w-full flex-col gap-7">
      <h1 className="text-[26px] font-bold tracking-tight">Drive Gallery</h1>
      <p role="status" className="sr-only">Loading your images…</p>
      <GalleryImageGrid>
        {imagePlaceholders.map(
          // Reserves a thumbnail and filename space in each loading tile.
          (placeholder) => (
            <div key={placeholder} aria-hidden="true" className="flex min-w-0 flex-col gap-2">
              <Shimmer className="aspect-square w-full rounded-lg md:aspect-[4/5] md:rounded-xl" />
              <Shimmer className="h-3 w-2/3" />
            </div>
          ),
        )}
      </GalleryImageGrid>
    </div>
  );
}

// Sends the user to Google to allow access to their Drive.
export function GalleryConnectPrompt() {
  return (
    <StatusPanel
      icon={<HardDrive className="size-7" />}
      title="Connect Google Drive"
      description="Allow Killobyte to view your images and save compressed copies. Your original files are never changed or deleted."
    >
      <AnimatedButton onClick={connectGoogleDrive}>
        <HardDrive className="size-4" />
        Connect Google Drive
      </AnimatedButton>
    </StatusPanel>
  );
}

// Explains why loading failed and offers another attempt.
export function GalleryError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert">
      <StatusPanel
        icon={<AlertCircle className="size-7 text-destructive" />}
        title="Images unavailable"
        description={message}
      >
        <AnimatedButton onClick={onRetry}>
          <RefreshCw className="size-4" />
          Try again
        </AnimatedButton>
      </StatusPanel>
    </div>
  );
}
