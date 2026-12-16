import "server-only";

import { requireAdmin } from "@/lib/auth/require-admin";
import { findUserUsage } from "./users.repository";
import type { UserListRequest } from "./users.types";

// Lists accounts and their compression totals for an admin.
export async function listUserUsage(request: UserListRequest) {
  await requireAdmin();
  return findUserUsage(request);
}
