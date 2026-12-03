import type { Metadata } from "next";
import Link from "next/link";
import { DriveGallery } from "@/components/gallery/drive-gallery";
import { compressionJobPath, isActiveCompressionJob } from "@/lib/api/compression-jobs";
import { getCurrentSession } from "@/lib/api/server-session";

export const metadata: Metadata = {
  title: "Drive Gallery — Killobyte",
};

// Shows the Drive gallery and recovers jobs started before a refresh or navigation.
export default async function GalleryPage() {
  const session = await getCurrentSession();
  const job = session?.currentJob;

  return (
    <>
      {job && isActiveCompressionJob(job.status) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-background p-4 text-sm shadow-sm">
          <p>A compression job is in progress.</p>
          <Link href={compressionJobPath(job.id)} className="font-semibold ui-accent-ink">View live progress</Link>
        </div>
      )}
      <DriveGallery />
    </>
  );
}
