import driveClient = require("../shared/drive-client");
import encryption = require("./drive-credential.encryption");
import credentialRepository = require("./drive-credential.repository");
import type { DriveConnection } from "./drive-credential.types";

// Persists Google consent so jobs can use it independently of a browser session.
async function storeRefreshToken(userId: string, refreshToken: string, scopes: string[], canUpload: boolean) {
  const encryptedRefreshToken = encryption.encryptToken(refreshToken);
  await credentialRepository.saveCredential(userId, encryptedRefreshToken, canUpload, scopes);
}

// Returns a usable grant and clears unreadable credentials so the user can reconnect.
async function readDriveConnection(userId: string): Promise<DriveConnection | null> {
  const credential = await credentialRepository.findCredential(userId);
  if (!credential) return null;

  try {
    return {
      refreshToken: encryption.decryptToken(credential.encryptedRefreshToken),
      canUpload: credential.canUpload,
    };
  } catch {
    console.error("A stored Drive credential could not be decrypted.");
    await credentialRepository.deleteCredential(userId, credential.encryptedRefreshToken);
    return null;
  }
}

// Removes a grant idempotently and preserves any replacement made since the failed request.
async function forgetDriveConnection(userId: string, expectedRefreshToken?: string) {
  if (expectedRefreshToken !== undefined) driveClient.forgetDriveClient(expectedRefreshToken);
  const credential = await credentialRepository.findCredential(userId);
  if (!credential) return;
  if (expectedRefreshToken !== undefined && encryption.decryptToken(credential.encryptedRefreshToken) !== expectedRefreshToken) return;
  await credentialRepository.deleteCredential(userId, credential.encryptedRefreshToken);
}

export = { storeRefreshToken, readDriveConnection, forgetDriveConnection };
