import "server-only";

import { requireAdmin } from "@/lib/auth/require-admin";
import { listRecentDays } from "@/lib/reporting-day";
import { countAllVisitors, countVisitorsByDay } from "./visitors.repository";
import type { DailyVisitors } from "./visitors.types";

export const reportedDays = 30;

// Reports the last 30 days of visitors, oldest first, with zeroes for days nobody visited.
export async function readVisitorReport(now = new Date()) {
  await requireAdmin();
  const recentDays = listRecentDays(reportedDays, now);
  const [counts, allVisitors] = await Promise.all([countVisitorsByDay(recentDays[0]), countAllVisitors()]);
  const countsByDay = new Map(counts.map((count) => [count.day, count]));
  const days: DailyVisitors[] = recentDays.map((day) => countsByDay.get(day) ?? { day, newVisitors: 0, returningVisitors: 0 });
  return { days, allVisitors };
}
