import type { Metadata } from "next";
import Link from "next/link";
import { JobHistory } from "@/components/activity/job-history";
import { getRecentJobs } from "@/lib/api/server-jobs";

export const metadata: Metadata = {
  title: "Activity & Jobs — Killobyte",
};

export const instant = false;

// Shows the signed-in user's persisted optimization history.
export default async function ActivityPage() {
  let jobs;
  try {
    jobs = await getRecentJobs();
  } catch {
    return (
      <section className="rounded-2xl border bg-background p-6">
        <h1 className="text-2xl font-semibold">Activity unavailable</h1>
        <p className="mt-2 text-sm">Your job history could not be loaded right now.</p>
        <Link href="/activity" className="mt-4 inline-block text-sm font-semibold ui-accent-ink">Try again</Link>
      </section>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-2 border-b pb-6">
        <h1 className="text-3xl font-semibold">Activity &amp; Jobs</h1>
        <p className="text-sm">Your recent Drive optimization batches and image results.</p>
      </div>
      <JobHistory jobs={jobs} />
    </>
  );
}
