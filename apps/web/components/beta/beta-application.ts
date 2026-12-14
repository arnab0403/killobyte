import type { BetaRequestPayload } from "@/lib/api/beta-request";

export type BetaApplication = {
  fullName: string;
  email: string;
  githubUsername: string;
  wantsToContribute: boolean;
};

export type BetaApplicationErrors = Partial<Record<"fullName" | "email" | "githubUsername", string>>;

export const EMPTY_BETA_APPLICATION: BetaApplication = {
  fullName: "",
  email: "",
  githubUsername: "",
  wantsToContribute: false,
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// GitHub usernames: 1–39 letters, digits, or single hyphens, never starting or ending with a hyphen.
const GITHUB_USERNAME_PATTERN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;
const GITHUB_PROFILE_PREFIX = /^(?:https?:\/\/)?(?:www\.)?github\.com\//i;

// Accepts a pasted profile link or an @handle and reduces it to the bare GitHub username.
export function normalizeGithubUsername(rawValue: string) {
  return rawValue.trim().replace(GITHUB_PROFILE_PREFIX, "").replace(/^@/, "").replace(/\/+$/, "");
}

// Checks each field and returns a friendly message for every one that needs fixing.
export function validateBetaApplication(application: BetaApplication): BetaApplicationErrors {
  const errors: BetaApplicationErrors = {};
  const fullName = application.fullName.trim();
  const email = application.email.trim();
  const githubUsername = normalizeGithubUsername(application.githubUsername);

  if (fullName.length < 2) errors.fullName = "Please enter your name.";
  if (!EMAIL_PATTERN.test(email)) errors.email = "Please enter a valid email address.";
  // The GitHub username is optional; only check it when the visitor typed one.
  if (githubUsername && !GITHUB_USERNAME_PATTERN.test(githubUsername)) errors.githubUsername = "That does not look like a GitHub username.";

  return errors;
}

export const BETA_CODE_LENGTH = 6;

// Keeps only the digits of a typed or pasted code, so "123 456" and "123-456" both work.
export function normalizeBetaCode(rawValue: string) {
  return rawValue.replace(/\D/g, "").slice(0, BETA_CODE_LENGTH);
}

// Builds the exact payload the API expects, with the name, email and GitHub username tidied.
// A blank GitHub username is sent as an empty string, which the API stores as "not provided".
export function toBetaRequestPayload(application: BetaApplication): BetaRequestPayload {
  return {
    fullName: application.fullName.trim(),
    email: application.email.trim(),
    githubUsername: normalizeGithubUsername(application.githubUsername),
    wantsToContribute: application.wantsToContribute,
  };
}
