import type { Metadata } from "next";
import { DailyChart } from "@/components/daily-chart";
import { DataTable, type TableColumn } from "@/components/data-table";
import { PageHeading } from "@/components/page-heading";
import { formatCount, formatDay } from "@/lib/format";
import type { DailyVisitors } from "@/modules/visitors/visitors.types";
import { readVisitorReport } from "@/modules/visitors/visitors.service";

export const metadata: Metadata = { title: "Visitors" };

// Checked with a color-blindness validator against the white background.
const series = [{ label: "new", color: "var(--accent)" }, { label: "returning", color: "#eb6834" }];

const columns: TableColumn<DailyVisitors>[] = [
  { label: "Day", render: ({ day }) => formatDay(day) },
  { label: "Visitors", isNumeric: true, render: ({ newVisitors, returningVisitors }) => <strong>{formatCount(newVisitors + returningVisitors)}</strong> },
  { label: "New", isNumeric: true, render: ({ newVisitors }) => formatCount(newVisitors) },
  { label: "Returning", isNumeric: true, render: ({ returningVisitors }) => formatCount(returningVisitors) },
];

// Shows how many people came each day, counted by IP address.
export default async function VisitorsPage() {
  const { days, allVisitors } = await readVisitorReport();
  return (
    <>
      <PageHeading title="Visitors" description={`Distinct IP addresses per day. ${formatCount(allVisitors)} have visited since tracking began.`} />
      <DailyChart title="Daily visitors, last 30 days" series={series} days={days.map(({ day, newVisitors, returningVisitors }) => ({ day, values: [newVisitors, returningVisitors] }))} />
      <DataTable caption="Visitors by day" columns={columns} rows={days.toReversed()} readKey={({ day }) => day} emptyMessage="No visits yet." />
    </>
  );
}
