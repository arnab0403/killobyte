// Keeps one user's long-lived Drive permission encrypted at rest.
export type DriveCredentialRecord = {
  _id: string;
  encryptedRefreshToken: string;
  canUpload: boolean;
  scopes: string[];
  connectedAt: Date;
  updatedAt: Date;
};

// Carries the server-only credential needed to act on a user's Drive.
export type DriveConnection = {
  refreshToken: string;
  canUpload: boolean;
};
