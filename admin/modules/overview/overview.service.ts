import "server-only";

import { requireAdmin } from "@/lib/auth/require-admin";
import { listRecentDays, readDayStart } from "@/lib/reporting-day";
import { sumGuestUsage } from "../guests/guests.repository";
import { countNewUsersByDay, countUsers } from "../users/users.repository";
import { readVisitorReport, reportedDays } from "../visitors/visitors.service";
import { sumAccountCompression } from "./overview.repository";

// Gathers the headline numbers and the 30-day charts for the first page.
export async function readOverview(now = new Date()) {
  await requireAdmin();
  const recentDays = listRecentDays(reportedDays, now);
  const [totalUsers, newUserCounts, visitors, accounts, guests] = await Promise.all([
    countUsers(),
    countNewUsersByDay(readDayStart(recentDays[0])),
    readVisitorReport(now),
    sumAccountCompression(),
    sumGuestUsage(),
  ]);
  const newUsersByDay = new Map(newUserCounts.map(({ day, count }) => [day, count]));
  const newUsers = recentDays.map((day) => ({ day, count: newUsersByDay.get(day) ?? 0 }));
  return { totalUsers, newUsers, visitorDays: visitors.days, accounts, guests };
}
