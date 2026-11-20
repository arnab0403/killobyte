import type { Metadata } from "next";
import { AutoOptimizePrompt } from "@/components/activity/auto-optimize-prompt";
import { JobResultsTable } from "@/components/activity/job-results-table";
import { JobStatCards } from "@/components/activity/job-stat-cards";
import { JobSummaryHeader } from "@/components/activity/job-summary-header";

export const metadata: Metadata = {
  title: "Activity & Jobs — Killobyte",
};

// Activity & Jobs page showing the result of the latest compression batch.
export default function ActivityPage() {
  return (
    <>
      <JobSummaryHeader />
      <JobStatCards />
      <JobResultsTable />
      <AutoOptimizePrompt />
    </>
  );
}
