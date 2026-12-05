import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DriveGallery } from "@/components/gallery/drive-gallery";
import { Shimmer } from "@/components/ui/shimmer";
import { compressionJobPath, isActiveCompressionJob } from "@/lib/api/compression-jobs";
import { getCurrentSession } from "@/lib/api/server-session";

export const metadata: Metadata = {
  title: "Drive Gallery — Killobyte",
};

// Shows the gallery shell while the current account's job banner is resolved.
export default function GalleryPage() {
  return (
    <>
      <Suspense fallback={
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-background p-4 shadow-sm">
          <Shimmer className="h-5 w-44 max-w-full" />
          <Shimmer className="h-5 w-24 max-w-full" />
        </div>
      }>
        <ActiveCompressionJob />
      </Suspense>
      <DriveGallery />
    </>
  );
}

// Looks up the account's live compression banner without blocking the gallery.
async function ActiveCompressionJob() {
  const session = await getCurrentSession();
  const job = session?.currentJob;
  if (!job || !isActiveCompressionJob(job.status)) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-background p-4 text-sm shadow-sm">
      <p>A compression job is in progress.</p>
      <Link href={compressionJobPath(job.id)} className="font-semibold ui-accent-ink">View live progress</Link>
    </div>
  );
}
