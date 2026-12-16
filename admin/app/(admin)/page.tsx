import { requireAdmin } from "@/lib/auth/require-admin";

// Opens the dashboard for a signed-in admin.
export default async function OverviewPage() {
  await requireAdmin();
  return <h1 className="text-2xl">Overview</h1>;
}
