// Temporary values kept in the session while the browser is at Google.
export type GoogleSignInAttempt = {
  state: string;
  nonce: string;
  codeVerifier: string;
  startedAt: number;
  expectedUserId?: string;
  returnJobId?: string;
};

// The short-lived Drive permission kept on the server after the user connects Drive.
export type DriveAccess = {
  accessToken: string;
  expiresAt: number;
  // False when the user did not allow Killobyte to save files to Drive.
  canUpload: boolean;
};

// The identity stored in the session after Google verifies the account.
export type AuthUser = {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
};
