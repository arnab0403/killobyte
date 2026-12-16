// What a visitor typed into the beta form, already validated and tidied by the controller.
export type BetaApplication = {
  fullName: string;
  /** Lower-case, so one address is always one record. */
  email: string;
  /** Optional; null when the visitor left it blank. */
  githubUsername: string | null;
  wantsToContribute: boolean;
};

// One person who submitted the beta form (collection "betaUsers"). Records are kept permanently,
// whether or not the email was ever verified. MongoDB's _id is the user's id.
export type BetaUserRecord = BetaApplication & {
  /** "pending" until the emailed code is entered, then "verified". */
  status: "pending" | "verified";
  /** The IP address of the latest form submission. */
  ip: string;
  /** When the form was first submitted for this address. */
  requestedAt: Date;
  /** When the code was entered correctly; null while pending. */
  verifiedAt: Date | null;
  /** When the confirmation email was delivered; null until then, or if it failed. */
  confirmationSentAt: Date | null;
  /** When the admin notice was delivered; null until then, or if it failed. */
  adminNotifiedAt: Date | null;
  /** When the access email was accepted for delivery; missing or null until an admin gives access. */
  accessGrantedAt?: Date | null;
  /** When an access email started sending, so two clicks cannot send two. Cleared when it fails. */
  accessEmailStartedAt?: Date | null;

  // Working data for the emailed code and its limits.
  /** HMAC of the one-time code; the code itself is never stored. Cleared once verified. */
  codeHash: string | null;
  codeExpiresAt: Date | null;
  failedAttempts: number;
  lastCodeSentAt: Date;
  sendCount: number;
  sendWindowStartedAt: Date;
};

// The reasons a request is turned down, each of which the web app explains differently.
export type BetaRequestFailureKind =
  | "rate-limited"
  | "invalid-code"
  | "code-expired"
  | "too-many-attempts"
  | "email-unavailable";

// What the web app learns after asking for a code.
export type StartOutcome =
  | { status: "code-sent"; expiresInMinutes: number; resendAvailableInSeconds: number }
  | { status: "already-verified" };

// What the admin dashboard learns after asking to give someone access.
export type GrantAccessOutcome = {
  status: "granted" | "not-found" | "not-verified" | "already-granted" | "in-progress" | "email-failed";
};

// What the web app learns after entering a code.
export type VerifyOutcome = { status: "verified" } | { status: "already-verified" };
