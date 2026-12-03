import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DriveConnectionCard } from "@/components/dashboard/drive-connection-card";
import { getCurrentSession } from "@/lib/api/server-session";

export const metadata: Metadata = {
  title: "Dashboard — Killobyte",
};

export const instant = false;

// Shows the next Drive action after the user signs in with Google.
export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const session = await getCurrentSession();
  if (!session) redirect("/connect");
  const driveError = (await searchParams).drive;

  return (
    <>
      <div className="flex flex-col gap-2 border-b pb-6">
        <h1 className="text-3xl font-semibold tracking-tight">Welcome, {session.user.name}</h1>
        <p className="text-sm">Choose images from Google Drive to make smaller copies.</p>
      </div>
      {driveError && (
        <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive">
          {driveError === "account-mismatch"
            ? "Choose the same Google account you used to sign in."
            : "Drive connection did not finish. Please try again."}
        </p>
      )}
      <DriveConnectionCard status={session.drive.status} />
    </>
  );
}
