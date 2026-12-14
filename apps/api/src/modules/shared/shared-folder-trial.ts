import process = require("node:process");

// Keeps the hidden shared-folder trial (users share Drive folders with Killobyte's service account) off
// unless an environment explicitly turns it on.
function isSharedFolderTrialEnabled() {
  return process.env.SHARED_FOLDER_TRIAL_ENABLED === "true";
}

export = { isSharedFolderTrialEnabled };
