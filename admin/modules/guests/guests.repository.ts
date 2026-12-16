import "server-only";

import { getDatabase } from "@/lib/database";
import { pageSize } from "@/lib/page-request";
import type { GuestTotals, GuestUsage } from "./guests.types";

// Combines the daily records of each IP address that compressed images without an account.
const groupByIp = [
  { $match: { userId: null } },
  { $group: {
    _id: "$ip",
    images: { $sum: "$images" },
    originalBytes: { $sum: "$originalBytes" },
    optimizedBytes: { $sum: "$optimizedBytes" },
    lastUsedAt: { $max: "$updatedAt" },
  } },
  { $set: { bytesSaved: { $subtract: ["$originalBytes", "$optimizedBytes"] } } },
];

// Returns the daily device-upload totals.
function uploadUsage() {
  return getDatabase().collection("uploadCompressionUsage");
}

// Lists one page of IP addresses, biggest savers first.
export function findGuestUsage(page: number) {
  return uploadUsage().aggregate<GuestUsage>([
    ...groupByIp,
    { $sort: { bytesSaved: -1, _id: 1 } },
    { $skip: (page - 1) * pageSize },
    { $limit: pageSize },
    { $project: { _id: 0, ip: "$_id", images: 1, originalBytes: 1, optimizedBytes: 1, bytesSaved: 1, lastUsedAt: 1 } },
  ]).toArray();
}

// Adds up everything compressed without an account.
export async function sumGuestUsage(): Promise<GuestTotals> {
  const [totals] = await uploadUsage().aggregate<GuestTotals>([
    ...groupByIp,
    { $group: { _id: null, guests: { $sum: 1 }, images: { $sum: "$images" }, bytesSaved: { $sum: "$bytesSaved" } } },
    { $project: { _id: 0 } },
  ]).toArray();
  return totals ?? { guests: 0, images: 0, bytesSaved: 0 };
}
