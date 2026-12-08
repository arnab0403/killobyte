// Temporary values kept in the session while the browser is at Google.
export type GoogleSignInAttempt = {
  state: string;
  nonce: string;
  codeVerifier: string;
  startedAt: number;
  expectedUserId?: string;
  returnJobId?: string;
};

// The identity stored in the session after Google verifies the account.
export type AuthUser = {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  plan: "free" | "premium";
};
