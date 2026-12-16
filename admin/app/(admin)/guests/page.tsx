import type { Metadata } from "next";
import { GuestTable } from "@/components/guest-table";
import { PageHeading } from "@/components/page-heading";
import { Pagination } from "@/components/pagination";
import { readPageParam } from "@/lib/page-request";
import { listGuestUsage } from "@/modules/guests/guests.service";

export const metadata: Metadata = { title: "Without an account" };

// Shows how much was compressed from each IP address without signing in.
export default async function GuestsPage({ searchParams }: PageProps<"/guests">) {
  const page = readPageParam((await searchParams).page);
  const { guests, totals } = await listGuestUsage(page);
  return (
    <>
      <PageHeading title="Without an account" description="Images compressed without signing in, by IP address. Records are deleted after 90 days." />
      <GuestTable guests={guests} />
      <Pagination pathname="/guests" page={page} total={totals.guests} />
    </>
  );
}
