import "server-only";

import { requireAdmin } from "@/lib/auth/require-admin";
import { requestBetaAccess } from "@/lib/killobyte-api";
import { countBetaRequests, findBetaRequests } from "./beta-requests.repository";
import type { BetaFilter, GiveAccessResult } from "./beta-requests.types";

// Lists one page of beta requests and the size of every list.
export async function listBetaRequests(filter: BetaFilter, page: number) {
  await requireAdmin();
  const [requests, counts] = await Promise.all([findBetaRequests(filter, page), countBetaRequests()]);
  return { requests, counts };
}

// Gives one person access through the main API, which owns the emails and the database changes.
export async function giveBetaAccess(betaRequestId: string): Promise<GiveAccessResult> {
  const admin = await requireAdmin();
  const problem = await requestBetaAccess(betaRequestId);
  if (problem) return { isGranted: false, message: problem };
  console.log(`Beta access for request ${betaRequestId} given by ${admin.adminId}.`);
  return { isGranted: true, message: "Access given. The welcome email is on its way." };
}
