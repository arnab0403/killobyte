import { DailyChart } from "@/components/daily-chart";
import { PageHeading } from "@/components/page-heading";
import { StatTile } from "@/components/stat-tile";
import { formatCount } from "@/lib/format";
import { formatBytes } from "@/lib/format-bytes";
import { readOverview } from "@/modules/overview/overview.service";

const chartColor = "var(--accent)";

// Answers how many users there are, how many people came today, and how much they compress.
export default async function OverviewPage() {
  const { totalUsers, newUsers, visitorDays, accounts, guests } = await readOverview();
  const visitors = visitorDays.map(({ day, newVisitors, returningVisitors }) => ({ day, values: [newVisitors + returningVisitors] }));
  const newUsersToday = newUsers.at(-1)?.count ?? 0;
  const visitorsToday = visitors.at(-1)?.values[0] ?? 0;

  return (
    <>
      <PageHeading title="Overview" description="Days start at midnight in India." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Total users" value={formatCount(totalUsers)} detail={`${formatCount(newUsersToday)} joined today`} />
        <StatTile label="Visitors today" value={formatCount(visitorsToday)} detail="Distinct IP addresses" />
        <StatTile label="Saved by users" value={formatBytes(accounts.bytesSaved)} detail={`${formatCount(accounts.images)} images, all time`} />
        <StatTile label="Saved without an account" value={formatBytes(guests.bytesSaved)} detail={`${formatCount(guests.images)} images, last 90 days`} />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <DailyChart title="Daily visitors, last 30 days" series={[{ label: "visitors", color: chartColor }]} days={visitors} />
        <DailyChart title="New users, last 30 days" series={[{ label: "new users", color: chartColor }]} days={newUsers.map(({ day, count }) => ({ day, values: [count] }))} />
      </div>
    </>
  );
}
