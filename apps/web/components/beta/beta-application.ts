import { LEGAL_DETAILS } from "@/components/legal/legal-details";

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
  if (!githubUsername) errors.githubUsername = "Please enter your GitHub username.";
  else if (!GITHUB_USERNAME_PATTERN.test(githubUsername)) errors.githubUsername = "That does not look like a GitHub username.";

  return errors;
}

// Builds a pre-filled email to the Killobyte team, since beta sign-ups are handled by email rather than stored by the app.
export function buildBetaApplicationEmailUrl(application: BetaApplication) {
  const githubUsername = normalizeGithubUsername(application.githubUsername);
  const role = application.wantsToContribute ? "Beta user and contributor" : "Beta user";
  const subject = `Beta sign-up: ${application.fullName.trim()}`;
  const body = [
    "Hi Killobyte team,",
    "",
    "I would like to join the Killobyte beta.",
    "",
    `Name: ${application.fullName.trim()}`,
    `Email: ${application.email.trim()}`,
    `GitHub: https://github.com/${githubUsername}`,
    `Joining as: ${role}`,
  ].join("\n");

  return `mailto:${LEGAL_DETAILS.contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
