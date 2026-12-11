import process = require("node:process");

// Keeps the hidden drive.file and Google Picker trial off unless an environment explicitly turns it on.
function isDriveFileTrialEnabled() {
  return process.env.DRIVE_FILE_TRIAL_ENABLED === "true";
}

export = { isDriveFileTrialEnabled };
