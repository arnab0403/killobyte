import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DriveConnectionCard } from "@/components/dashboard/drive-connection-card";
import { AccountSummaryCards } from "@/components/dashboard/account-summary-cards";
import { UserAvatar } from "@/components/workspace/user-avatar";
import { getCurrentSession } from "@/lib/api/server-session";

export const metadata: Metadata = {
  title: "Dashboard — Killobyte",
};

export const instant = false;

// Turns the Drive callback reason into a message that guides the user's next action.
function describeDriveError(driveError: string | string[]) {
  if (driveError === "account-mismatch") return "Choose the same Google account you used to sign in.";
  if (driveError === "declined") return "Drive access wasn’t granted. Connect Drive below when you’re ready to choose images.";
  return "Drive connection did not finish. Please try again.";
}

// Shows the next Drive action after the user signs in with Google.
export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const session = await getCurrentSession();
  if (!session) redirect("/connect");
  const driveError = (await searchParams).drive;

  return (
    <>
      <div className="flex items-center gap-4 border-b pb-6">
        <UserAvatar name={session.user.name} avatarUrl={session.user.avatarUrl} className="size-14" />
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-semibold tracking-tight">Welcome, {session.user.name}</h1>
          <p className="text-sm">{session.user.email}</p>
        </div>
      </div>
      {driveError && (
        <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive">
          {describeDriveError(driveError)}
        </p>
      )}
      <DriveConnectionCard status={session.drive.status} />
      <AccountSummaryCards stats={session.stats} currentJob={session.currentJob} />
      <p className="text-xs text-secondary">Your original Drive images remain in place. The size shown above compares them with their optimized copies.</p>
    </>
  );
}
