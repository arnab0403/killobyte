import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DriveConnectionCard } from "@/components/dashboard/drive-connection-card";
import { getCurrentSession } from "@/lib/api/server-session";

export const metadata: Metadata = {
  title: "Dashboard — Killobyte",
};

export const instant = false;

// Shows the next Drive action after the user signs in with Google.
export default async function DashboardPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/connect");

  return (
    <>
      <div className="flex flex-col gap-2 border-b pb-6">
        <h1 className="text-3xl font-semibold tracking-tight">Welcome, {session.user.name}</h1>
        <p className="text-sm">Choose images from Google Drive to make smaller copies.</p>
      </div>
      <DriveConnectionCard connected={session.drive.connected} />
    </>
  );
}
