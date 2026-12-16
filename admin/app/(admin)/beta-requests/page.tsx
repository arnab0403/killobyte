import type { Metadata } from "next";
import { BetaFilters } from "@/components/beta-filters";
import { BetaRequestTable } from "@/components/beta-request-table";
import { PageHeading } from "@/components/page-heading";
import { Pagination } from "@/components/pagination";
import { readBetaListRequest } from "@/modules/beta-requests/beta-requests.request";
import { listBetaRequests } from "@/modules/beta-requests/beta-requests.service";

export const metadata: Metadata = { title: "Beta requests" };

// Shows who asked to join the beta and lets an admin welcome them.
export default async function BetaRequestsPage({ searchParams }: PageProps<"/beta-requests">) {
  const { filter, page } = readBetaListRequest(await searchParams);
  const { requests, counts } = await listBetaRequests(filter, page);
  return (
    <>
      <PageHeading title="Beta requests" description="Give access sends a welcome email from no-reply@killobyte.in, written for beta users or for contributors." />
      <p className="rounded-2xl border bg-surface p-4 text-sm text-foreground">
        <strong>Add the person in Google first.</strong> While the Google app is in Testing mode, only its test users can sign in.
        Add their email under Audience in Google Cloud, then click Give access here.
      </p>
      <BetaFilters current={filter} counts={counts} />
      <BetaRequestTable requests={requests} filter={filter} />
      <Pagination pathname="/beta-requests" page={page} total={counts[filter]} query={{ status: filter }} />
    </>
  );
}
