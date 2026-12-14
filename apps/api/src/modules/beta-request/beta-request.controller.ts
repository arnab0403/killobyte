import clientIp = require("../ip-usage/client-ip");
import betaRequestService = require("./beta-request.service");
import type { NextFunction, Request, Response } from "express";
import type { BetaApplication } from "./beta-request.types";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// GitHub usernames: 1–39 letters, digits, or single hyphens, never starting or ending with a hyphen.
const githubUsernamePattern = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;
const codePattern = /^\d{6}$/;
const maxEmailLength = 254;
const maxNameLength = 100;

// Sends a failure in the shape the web app reads.
function sendFailure(response: Response, status: number, error: string, message: string, extra: Record<string, unknown> = {}) {
  response.status(status).json({ error, message, ...extra });
}

// Reads a text field from the body, or null when it is missing or not text.
function readText(body: unknown, key: string) {
  if (typeof body !== "object" || body === null || !(key in body)) return null;
  const value = (body as Record<string, unknown>)[key];
  return typeof value === "string" ? value : null;
}

// Validates the form fields and returns them tidied, or null when anything required is missing or malformed.
// The GitHub username is optional, but one that is given must be a real GitHub username.
function readBetaApplication(body: unknown): BetaApplication | null {
  const fullName = readText(body, "fullName")?.trim();
  const email = readText(body, "email")?.trim().toLowerCase();
  const githubUsername = readText(body, "githubUsername")?.trim() || null;
  const wantsToContribute = typeof body === "object" && body !== null && (body as Record<string, unknown>).wantsToContribute;

  if (!fullName || fullName.length < 2 || fullName.length > maxNameLength) return null;
  // Control characters such as line breaks have no place in a name.
  if (/\p{Cc}/u.test(fullName)) return null;
  if (!email || email.length > maxEmailLength || !emailPattern.test(email)) return null;
  if (githubUsername !== null && !githubUsernamePattern.test(githubUsername)) return null;
  if (typeof wantsToContribute !== "boolean") return null;
  return { fullName, email, githubUsername, wantsToContribute };
}

// Validates the email and six-digit code of a verification request, or returns null.
function readVerification(body: unknown) {
  const email = readText(body, "email")?.trim().toLowerCase();
  const code = readText(body, "code")?.trim();
  if (!email || email.length > maxEmailLength || !emailPattern.test(email)) return null;
  if (!code || !codePattern.test(code)) return null;
  return { email, code };
}

// Chooses the HTTP status for each reason a request can be turned down.
function sendBetaRequestError(response: Response, error: unknown) {
  if (!(error instanceof betaRequestService.BetaRequestError)) {
    console.error("Beta request failed:", error instanceof Error ? error.message : "Unknown error");
    sendFailure(response, 503, "BetaUnavailable", "The beta sign-up is unavailable. Try again in a moment.");
    return;
  }

  const details = { retryAfterSeconds: error.retryAfterSeconds, attemptsRemaining: error.attemptsRemaining };
  switch (error.kind) {
    case "rate-limited":
      if (error.retryAfterSeconds !== null) response.set("Retry-After", String(error.retryAfterSeconds));
      sendFailure(response, 429, "RateLimited", error.message, details);
      return;
    case "invalid-code":
      sendFailure(response, 400, "InvalidCode", error.message, details);
      return;
    case "code-expired":
      sendFailure(response, 410, "CodeExpired", error.message, details);
      return;
    case "too-many-attempts":
      sendFailure(response, 429, "TooManyAttempts", error.message, details);
      return;
    case "email-unavailable":
      sendFailure(response, 503, "EmailUnavailable", error.message, details);
      return;
  }
}

// Builds the handlers behind the beta sign-up form, which only the Killobyte website may call.
function createBetaRequestController({ webOrigin }: { webOrigin: string }) {
  // Stops other websites from using this server to email strangers, and keeps answers out of caches.
  function requireWebsiteOrigin(request: Request, response: Response, next: NextFunction) {
    response.set("Cache-Control", "no-store");
    if (request.get("origin") !== webOrigin) {
      sendFailure(response, 403, "OriginNotAllowed", "The beta sign-up is only available from the Killobyte website.");
      return;
    }
    next();
  }

  // Emails a one-time code to the address typed into the beta form.
  async function startRequest(request: Request, response: Response) {
    const application = readBetaApplication(request.body);
    if (!application) {
      sendFailure(response, 400, "InvalidRequest", "Check your name, email, and GitHub username, then try again.");
      return;
    }
    const ip = clientIp.readClientIp(request);
    if (!ip) {
      sendFailure(response, 503, "ClientIpUnavailable", "Your address could not be determined. Try again.");
      return;
    }

    try {
      response.json(await betaRequestService.startRequest(application, ip));
    } catch (error) {
      sendBetaRequestError(response, error);
    }
  }

  // Checks the code from the email and, when it is right, completes the beta request.
  async function verifyRequest(request: Request, response: Response) {
    const verification = readVerification(request.body);
    if (!verification) {
      sendFailure(response, 400, "InvalidRequest", "Enter the six-digit code from your email.");
      return;
    }

    try {
      response.json(await betaRequestService.verifyRequest(verification.email, verification.code));
    } catch (error) {
      sendBetaRequestError(response, error);
    }
  }

  // Explains bodies that are not valid JSON instead of returning Express's default error page.
  function handleBodyError(error: unknown, _request: Request, response: Response, next: NextFunction) {
    if (typeof error === "object" && error !== null && "type" in error && (error.type === "entity.parse.failed" || error.type === "entity.too.large")) {
      sendFailure(response, 400, "InvalidRequest", "The request could not be read.");
      return;
    }
    next(error);
  }

  return { requireWebsiteOrigin, startRequest, verifyRequest, handleBodyError };
}

export = createBetaRequestController;
