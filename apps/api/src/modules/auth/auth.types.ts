// The Drive permission a connection asks for: read access to every file, or the per-file trial access.
export type DriveAccessMode = "full" | "file";

// Temporary values kept in the session while the browser is at Google.
export type GoogleSignInAttempt = {
  state: string;
  nonce: string;
  codeVerifier: string;
  startedAt: number;
  expectedUserId?: string;
  returnJobId?: string;
  // Set only for the shared-folder trial's per-file connection; a missing value means the full Drive flow.
  driveAccess?: DriveAccessMode;
};

// The identity stored in the session after Google verifies the account.
export type AuthUser = {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  plan: "free" | "premium";
};
