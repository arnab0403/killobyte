import "server-only";

import type { Document } from "mongodb";
import { getDatabase } from "@/lib/database";
import { pageSize } from "@/lib/page-request";
import type { BetaFilter, BetaFilterCounts, BetaRequest } from "./beta-requests.types";

// A missing accessGrantedAt also matches null, so requests from before this feature count as waiting.
const filters: Record<BetaFilter, Document> = {
  waiting: { status: "verified", accessGrantedAt: null },
  granted: { status: "verified", accessGrantedAt: { $ne: null } },
  unverified: { status: "pending" },
};

// Whoever has waited longest comes first; the other lists show the latest activity first.
const sortStages: Record<BetaFilter, Document> = {
  waiting: { requestedAt: 1, _id: 1 },
  granted: { accessGrantedAt: -1, _id: 1 },
  unverified: { requestedAt: -1, _id: 1 },
};

// Returns the beta form submissions.
function betaUsers() {
  return getDatabase().collection("betaUsers");
}

// Lists one page of requests in one state.
export function findBetaRequests(filter: BetaFilter, page: number) {
  return betaUsers().aggregate<BetaRequest>([
    { $match: filters[filter] },
    { $sort: sortStages[filter] },
    { $skip: (page - 1) * pageSize },
    { $limit: pageSize },
    { $project: {
      _id: 0, id: { $toString: "$_id" }, fullName: 1, email: 1, wantsToContribute: 1, requestedAt: 1,
      githubUsername: { $ifNull: ["$githubUsername", null] },
      accessGrantedAt: { $ifNull: ["$accessGrantedAt", null] },
    } },
  ]).toArray();
}

// Counts the requests in every state for the filter links.
export async function countBetaRequests(): Promise<BetaFilterCounts> {
  const [waiting, granted, unverified] = await Promise.all([
    betaUsers().countDocuments(filters.waiting),
    betaUsers().countDocuments(filters.granted),
    betaUsers().countDocuments(filters.unverified),
  ]);
  return { waiting, granted, unverified };
}
