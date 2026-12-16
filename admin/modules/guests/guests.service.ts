import "server-only";

import { requireAdmin } from "@/lib/auth/require-admin";
import { findGuestUsage, sumGuestUsage } from "./guests.repository";

// Lists compression by IP address for people who did not sign in.
export async function listGuestUsage(page: number) {
  await requireAdmin();
  const [guests, totals] = await Promise.all([findGuestUsage(page), sumGuestUsage()]);
  return { guests, totals };
}
