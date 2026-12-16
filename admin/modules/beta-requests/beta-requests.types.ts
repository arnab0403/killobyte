export const betaFilterOptions = {
  waiting: "Waiting for access",
  granted: "Access given",
  unverified: "Email not verified",
} as const;

export type BetaFilter = keyof typeof betaFilterOptions;

// One person who asked to join the beta, without the verification data kept beside it.
export type BetaRequest = {
  id: string;
  fullName: string;
  email: string;
  githubUsername: string | null;
  wantsToContribute: boolean;
  requestedAt: Date;
  accessGrantedAt: Date | null;
};

export type BetaFilterCounts = Record<BetaFilter, number>;

// What the Give access button shows after a click; null before the first one.
export type GiveAccessResult = { isGranted: boolean; message: string } | null;
