import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { compressionJobPath, isActiveCompressionJob } from "@/lib/api/compression-jobs";
import { getCurrentSession } from "@/lib/api/server-session";

export const metadata: Metadata = {
  title: "Compressing Batch — Killobyte",
};

// Recovers a current job when a browser opens the progress route without its ID.
export default async function BatchRunningPage() {
  const session = await getCurrentSession();
  const job = session?.currentJob;
  redirect(job && isActiveCompressionJob(job.status) ? compressionJobPath(job.id) : "/activity");
}
