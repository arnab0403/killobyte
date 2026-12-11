import "server-only";

// What the browser needs to open the Google Picker for the drive.file trial.
export type DrivePickerConfig = {
  apiKey: string;
  projectNumber: string;
};

export type DrivePickerTrialSettings =
  | { status: "disabled" }
  | { status: "misconfigured"; missing: string[] }
  | { status: "ready"; config: DrivePickerConfig };

// Reads the trial settings at request time, so turning the trial on or off needs no rebuild.
export function readDrivePickerTrialSettings(): DrivePickerTrialSettings {
  if (process.env.DRIVE_FILE_TRIAL_ENABLED !== "true") return { status: "disabled" };

  const apiKey = process.env.GOOGLE_PICKER_API_KEY?.trim() ?? "";
  const projectNumber = process.env.GOOGLE_PROJECT_NUMBER?.trim() ?? "";
  const missing = [
    ...(apiKey ? [] : ["GOOGLE_PICKER_API_KEY"]),
    ...(/^\d+$/.test(projectNumber) ? [] : ["GOOGLE_PROJECT_NUMBER (digits only)"]),
  ];
  if (missing.length > 0) return { status: "misconfigured", missing };
  return { status: "ready", config: { apiKey, projectNumber } };
}
