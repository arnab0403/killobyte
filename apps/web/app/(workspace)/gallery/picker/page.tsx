import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { PickerTrialView } from "@/components/drive-picker/picker-trial-view";
import { readDrivePickerTrialSettings } from "@/lib/drive-picker-config";

export const metadata: Metadata = {
  title: "Pick from Drive (trial) — Killobyte",
};

export const instant = false;

// Hidden drive.file trial page; it exists only while DRIVE_FILE_TRIAL_ENABLED is true on the web server.
export default async function DrivePickerTrialPage() {
  // Reads the trial settings per request, so they are never frozen into the build.
  await connection();
  const settings = readDrivePickerTrialSettings();
  if (settings.status === "disabled") notFound();

  if (settings.status === "misconfigured") {
    return (
      <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
        The Drive Picker trial is on but not configured. Set {settings.missing.join(" and ")} in apps/web/.env.local,
        then restart the web server.
      </p>
    );
  }

  return <PickerTrialView config={settings.config} />;
}
