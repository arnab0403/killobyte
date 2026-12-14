export type BetaRequestPayload = {
  fullName: string;
  email: string;
  githubUsername: string;
  wantsToContribute: boolean;
};

export type BetaCodeRequestResult =
  | { status: "code-sent"; expiresInMinutes: number; resendAvailableInSeconds: number }
  | { status: "already-verified" };

export type BetaVerificationResult = { status: "verified" } | { status: "already-verified" };

// A failure from the beta sign-up API, with the details the form needs to explain it.
export class BetaRequestError extends Error {
  readonly code: string;
  readonly retryAfterSeconds: number | null;
  readonly attemptsRemaining: number | null;

  constructor(code: string, message: string, retryAfterSeconds: number | null, attemptsRemaining: number | null) {
    super(message);
    this.name = "BetaRequestError";
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
    this.attemptsRemaining = attemptsRemaining;
  }
}

// Sends a JSON body to a beta endpoint and turns any error response into a BetaRequestError.
async function postBetaRequest<Result>(path: string, body: unknown): Promise<Result> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new BetaRequestError("NetworkError", "We could not reach Killobyte. Check your connection and try again.", null, null);
  }

  const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (!response.ok) {
    throw new BetaRequestError(
      typeof payload?.error === "string" ? payload.error : "RequestFailed",
      typeof payload?.message === "string" ? payload.message : "Something went wrong. Try again in a moment.",
      typeof payload?.retryAfterSeconds === "number" ? payload.retryAfterSeconds : null,
      typeof payload?.attemptsRemaining === "number" ? payload.attemptsRemaining : null,
    );
  }
  return payload as Result;
}

// Emails a one-time code to the address in the beta form.
export function requestBetaCode(application: BetaRequestPayload) {
  return postBetaRequest<BetaCodeRequestResult>("/api/beta/requests", application);
}

// Submits the code from the email, which completes the beta request when it is correct.
export function verifyBetaCode(email: string, code: string) {
  return postBetaRequest<BetaVerificationResult>("/api/beta/requests/verify", { email, code });
}
