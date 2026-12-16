import "server-only";

import type { Document } from "mongodb";
import { getDatabase } from "@/lib/database";
import { pageSize } from "@/lib/page-request";
import { indiaTimeZone } from "@/lib/reporting-day";
import type { UserListRequest, UserSort, UserUsagePage } from "./users.types";

// The ID breaks ties, so an account cannot appear on two pages.
const sortStages: Record<UserSort, Document> = {
  saved: { bytesSaved: -1, _id: 1 },
  images: { images: -1, _id: 1 },
  original: { originalBytes: -1, _id: 1 },
  newest: { createdAt: -1, _id: 1 },
  lastLogin: { lastLoginAt: -1, _id: 1 },
};

// Returns the account profiles; IDs are Google account identifiers stored as text.
function users() {
  return getDatabase().collection<{ _id: string }>("users");
}

// Totals one kind of compression record for the account being read.
function lookupTotals(collection: string, field: string, images: Document): Document {
  return {
    $lookup: {
      from: collection,
      localField: "_id",
      foreignField: "userId",
      pipeline: [{
        $group: { _id: null, images, originalBytes: { $sum: "$originalBytes" }, optimizedBytes: { $sum: "$optimizedBytes" } },
      }],
      as: field,
    },
  };
}

// Adds an account's Drive and device totals, treating missing records as zero.
function sumTotals(value: string) {
  return { $add: [{ $sum: `$drive.${value}` }, { $sum: `$device.${value}` }] };
}

// Matches the typed text literally in a name, email or IP address.
function buildSearch(search: string): Document {
  if (!search) return {};
  const pattern = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  return { $or: [{ name: pattern }, { email: pattern }, { lastIp: pattern }] };
}

// Lists one page of accounts with what each has compressed.
export async function findUserUsage({ search, sort, page }: UserListRequest): Promise<UserUsagePage> {
  const filter = buildSearch(search);
  const [total, userRows] = await Promise.all([
    users().countDocuments(filter),
    users().aggregate<UserUsagePage["users"][number]>([
      { $match: filter },
      lookupTotals("optimizationResults", "drive", { $sum: 1 }),
      lookupTotals("uploadCompressionUsage", "device", { $sum: "$images" }),
      { $set: {
        driveImages: { $sum: "$drive.images" },
        deviceImages: { $sum: "$device.images" },
        images: sumTotals("images"),
        originalBytes: sumTotals("originalBytes"),
        optimizedBytes: sumTotals("optimizedBytes"),
      } },
      { $set: { bytesSaved: { $subtract: ["$originalBytes", "$optimizedBytes"] } } },
      { $sort: sortStages[sort] },
      { $skip: (page - 1) * pageSize },
      { $limit: pageSize },
      // Names every returned field, so anything later added to an account is not exposed by accident.
      { $project: {
        _id: 0, id: "$_id", name: 1, email: 1, createdAt: 1, lastLoginAt: 1,
        plan: { $cond: [{ $eq: ["$plan", "premium"] }, "premium", "free"] },
        lastIp: { $ifNull: ["$lastIp", null] },
        driveImages: 1, deviceImages: 1, images: 1, originalBytes: 1, optimizedBytes: 1, bytesSaved: 1,
      } },
    ]).toArray(),
  ]);
  return { users: userRows, total };
}

// Counts every account.
export function countUsers() {
  return users().countDocuments();
}

// Counts accounts created on each India calendar day since the given moment.
export function countNewUsersByDay(since: Date) {
  return users().aggregate<{ day: string; count: number }>([
    { $match: { createdAt: { $gte: since } } },
    { $group: { _id: { $dateToString: { date: "$createdAt", format: "%Y-%m-%d", timezone: indiaTimeZone } }, count: { $sum: 1 } } },
    { $project: { _id: 0, day: "$_id", count: 1 } },
  ]).toArray();
}
