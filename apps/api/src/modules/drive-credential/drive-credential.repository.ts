import databaseService = require("../database/database.service");
import type { DriveCredentialRecord } from "./drive-credential.types";

// Opens the collection keyed by the same Google user ID as the user profiles.
function credentials() {
  return databaseService.getDatabase().collection<DriveCredentialRecord>("driveCredentials");
}

// Replaces a user's grant on reconnect while preserving the original connection date.
function saveCredential(userId: string, encryptedRefreshToken: string, canUpload: boolean, scopes: string[]) {
  const now = new Date();
  return credentials().updateOne(
    { _id: userId },
    {
      $set: { encryptedRefreshToken, canUpload, scopes, updatedAt: now },
      $setOnInsert: { connectedAt: now },
    },
    { upsert: true },
  );
}

// Finds the Drive permission for the authenticated account.
function findCredential(userId: string) {
  return credentials().findOne({ _id: userId });
}

// Deletes only the version that was read so an older request cannot erase a reconnect.
function deleteCredential(userId: string, encryptedRefreshToken: string) {
  return credentials().deleteOne({ _id: userId, encryptedRefreshToken });
}

export = { saveCredential, findCredential, deleteCredential };
