import "server-only";

import { getDatabase } from "@/lib/database";
import { indiaTimeZone } from "@/lib/reporting-day";
import type { DailyVisitors } from "./visitors.types";

// Counts each day's IP addresses; an address is new on the day of its first recorded visit.
export function countVisitorsByDay(sinceDay: string) {
  const isFirstDay = {
    $eq: ["$day", { $dateToString: { date: { $first: "$visitor.firstSeenAt" }, format: "%Y-%m-%d", timezone: indiaTimeZone } }],
  };
  return getDatabase().collection("dailyVisits").aggregate<DailyVisitors>([
    { $match: { day: { $gte: sinceDay } } },
    { $lookup: { from: "visitorIps", localField: "ip", foreignField: "ip", as: "visitor" } },
    { $group: {
      _id: "$day",
      newVisitors: { $sum: { $cond: [isFirstDay, 1, 0] } },
      returningVisitors: { $sum: { $cond: [isFirstDay, 0, 1] } },
    } },
    { $project: { _id: 0, day: "$_id", newVisitors: 1, returningVisitors: 1 } },
  ]).toArray();
}

// Counts every distinct IP address ever recorded.
export function countAllVisitors() {
  return getDatabase().collection("visitorIps").countDocuments();
}
