import crypto = require("node:crypto");
import process = require("node:process");
import emailService = require("../email/email.service");
import betaUserRepository = require("./beta-user.repository");
import type {
  BetaApplication,
  BetaRequestFailureKind,
  BetaUserRecord,
  StartOutcome,
  VerifyOutcome,
} from "./beta-request.types";

const codeLength = 6;
const codeLifetimeMinutes = 10;
const resendCooldownMs = 60_000;
const maxCodeAttempts = 5;
const maxCodeSendsPerHour = 5;
const maxAddressesPerIpPerHour = 10;
const oneHourMs = 60 * 60_000;

// A request turned down for a reason the visitor can understand and, usually, fix.
class BetaRequestError extends Error {
  readonly kind: BetaRequestFailureKind;
  readonly retryAfterSeconds: number | null;
  readonly attemptsRemaining: number | null;

  constructor(
    kind: BetaRequestFailureKind,
    message: string,
    details: { retryAfterSeconds?: number; attemptsRemaining?: number } = {},
  ) {
    super(message);
    this.name = "BetaRequestError";
    this.kind = kind;
    this.retryAfterSeconds = details.retryAfterSeconds ?? null;
    this.attemptsRemaining = details.attemptsRemaining ?? null;
  }
}

// Hashes a value with the server secret, so stored codes and IP addresses are useless if the database leaks.
function hashWithSecret(purpose: string, value: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET must be set before beta requests can be verified.");
  return crypto.createHmac("sha256", secret).update(`${purpose}:${value}`).digest("hex");
}

// Binds a code to one email address, so a code sent to one person cannot verify another.
function hashCode(email: string, code: string) {
  return hashWithSecret("beta-code", `${email}:${code}`);
}

// Creates an unpredictable six-digit code, keeping any leading zeros.
function generateCode() {
  return crypto.randomInt(0, 10 ** codeLength).toString().padStart(codeLength, "0");
}

// Compares two hashes without revealing, through timing, how many leading characters matched.
function hashesMatch(expectedHash: string, receivedHash: string) {
  const expected = Buffer.from(expectedHash, "hex");
  const received = Buffer.from(receivedHash, "hex");
  return expected.length === received.length && crypto.timingSafeEqual(expected, received);
}

// Turns a remaining wait in milliseconds into whole seconds for the visitor.
function toWaitSeconds(waitMs: number) {
  return Math.max(1, Math.ceil(waitMs / 1000));
}

// Splits the ADMIN_EMAIL setting into addresses, so several people can receive the notification.
function readAdminEmails() {
  return (process.env.ADMIN_EMAIL ?? "").split(",").map((address) => address.trim()).filter(Boolean);
}

// Refuses the request when this IP or this address has asked for too many codes recently.
function assertWithinSendLimits(existing: BetaUserRecord | null, ip: string, recentRequestsFromIp: number, now: Date) {
  const windowStart = new Date(now.getTime() - oneHourMs);
  const wasCountedForIp = existing !== null && existing.ip === ip && existing.lastCodeSentAt >= windowStart;
  if (!wasCountedForIp && recentRequestsFromIp >= maxAddressesPerIpPerHour) {
    throw new BetaRequestError("rate-limited", "Too many requests from your network. Try again in an hour.", { retryAfterSeconds: 3600 });
  }

  if (existing && existing.sendWindowStartedAt >= windowStart && existing.sendCount >= maxCodeSendsPerHour) {
    const waitMs = existing.sendWindowStartedAt.getTime() + oneHourMs - now.getTime();
    throw new BetaRequestError("rate-limited", "That address has asked for too many codes. Try again later.", { retryAfterSeconds: toWaitSeconds(waitMs) });
  }
}

// Sends the six-digit code to the address that was typed into the form.
async function sendCodeEmail(application: BetaApplication, code: string) {
  await emailService.sendTemplatedEmail({
    to: application.email,
    subject: "Your Killobyte verification code",
    templateName: "beta-otp",
    values: { name: application.fullName, code, expiresInMinutes: String(codeLifetimeMinutes) },
  });
}

// Checks the form details, then emails a one-time code that must be entered before the request counts.
async function startRequest(application: BetaApplication, ip: string): Promise<StartOutcome> {
  const now = new Date();
  const existing = await betaUserRepository.findByEmail(application.email);
  if (existing?.status === "verified") return { status: "already-verified" };

  const windowStart = new Date(now.getTime() - oneHourMs);
  assertWithinSendLimits(existing, ip, await betaUserRepository.countRequestsFromIp(ip, windowStart), now);

  const isWindowOpen = existing !== null && existing.sendWindowStartedAt >= windowStart;
  const code = generateCode();
  const codeHash = hashCode(application.email, code);
  const issued = await betaUserRepository.issueCode({
    application,
    codeHash,
    codeExpiresAt: new Date(now.getTime() + codeLifetimeMinutes * 60_000),
    ip,
    now,
    cooldownMs: resendCooldownMs,
    sendCount: isWindowOpen ? existing.sendCount + 1 : 1,
    sendWindowStartedAt: isWindowOpen ? existing.sendWindowStartedAt : now,
  });
  if (issued === "cooldown") {
    const elapsedMs = existing ? now.getTime() - existing.lastCodeSentAt.getTime() : 0;
    throw new BetaRequestError("rate-limited", "A code was just sent. Wait a moment before asking for another.", {
      retryAfterSeconds: toWaitSeconds(resendCooldownMs - elapsedMs),
    });
  }

  try {
    await sendCodeEmail(application, code);
  } catch (error) {
    console.error("Beta code email failed:", error instanceof Error ? error.message : "Unknown error");
    await betaUserRepository.releaseCodeAfterSendFailure(application.email, codeHash);
    throw new BetaRequestError("email-unavailable", "The verification email could not be sent. Try again in a moment.");
  }
  return { status: "code-sent", expiresInMinutes: codeLifetimeMinutes, resendAvailableInSeconds: resendCooldownMs / 1000 };
}

// Explains why no attempt could be spent: nothing to verify, already done, expired, or out of attempts.
async function explainRejectedAttempt(email: string, now: Date): Promise<VerifyOutcome> {
  const record = await betaUserRepository.findByEmail(email);
  if (record?.status === "verified") return { status: "already-verified" };
  if (!record || !record.codeHash) {
    throw new BetaRequestError("invalid-code", "That code is not correct. Ask for a new code.");
  }
  if (record.failedAttempts >= maxCodeAttempts) {
    throw new BetaRequestError("too-many-attempts", "Too many incorrect codes. Ask for a new code.");
  }
  if (!record.codeExpiresAt || record.codeExpiresAt <= now) {
    throw new BetaRequestError("code-expired", "That code has expired. Ask for a new code.");
  }
  throw new BetaRequestError("invalid-code", "That code is not correct. Ask for a new code.");
}

// Sends the requester's confirmation email, which only a verified request ever receives.
async function sendConfirmationEmail(record: BetaUserRecord) {
  await emailService.sendTemplatedEmail({
    to: record.email,
    subject: "We've received your Killobyte beta request",
    templateName: "beta-confirmation",
    values: { name: record.fullName },
  });
  await betaUserRepository.recordDeliveries(record.email, { confirmationSentAt: new Date() });
}

// Tells the admin about a newly verified request, with everything needed to grant access.
async function sendAdminNotification(record: BetaUserRecord) {
  const adminEmails = readAdminEmails();
  if (adminEmails.length === 0) throw new Error("ADMIN_EMAIL is not set, so the admin was not notified.");
  await emailService.sendTemplatedEmail({
    to: adminEmails,
    subject: `New Killobyte beta request: ${record.fullName}`,
    templateName: "beta-admin-notification",
    values: {
      name: record.fullName,
      email: record.email,
      githubUrl: record.githubUsername ? `https://github.com/${record.githubUsername}` : "Not provided",
      role: record.wantsToContribute ? "Beta user and contributor" : "Beta user",
      verifiedAt: (record.verifiedAt ?? new Date()).toISOString(),
    },
  });
  await betaUserRepository.recordDeliveries(record.email, { adminNotifiedAt: new Date() });
}

// Sends both emails after verification; a failed email is logged and never undoes the verification.
async function sendVerifiedEmails(record: BetaUserRecord) {
  const results = await Promise.allSettled([sendConfirmationEmail(record), sendAdminNotification(record)]);
  for (const result of results) {
    if (result.status === "rejected") {
      console.error("Beta email failed:", result.reason instanceof Error ? result.reason.message : "Unknown error");
    }
  }
}

// Accepts the request as verified only for the right, unexpired code, then sends the confirmation and admin emails.
async function verifyRequest(email: string, code: string): Promise<VerifyOutcome> {
  const now = new Date();
  const attempt = await betaUserRepository.consumeAttempt(email, now, maxCodeAttempts);
  if (!attempt?.codeHash) return explainRejectedAttempt(email, now);

  if (!hashesMatch(attempt.codeHash, hashCode(email, code))) {
    const attemptsRemaining = Math.max(0, maxCodeAttempts - (attempt.failedAttempts + 1));
    throw new BetaRequestError(
      "invalid-code",
      attemptsRemaining > 0 ? "That code is not correct. Check it and try again." : "Too many incorrect codes. Ask for a new code.",
      { attemptsRemaining },
    );
  }

  const verified = await betaUserRepository.markVerified(email, attempt.codeHash, now);
  // A parallel request with the same code verified it first and already sent the emails.
  if (!verified) return { status: "verified" };

  await sendVerifiedEmails(verified);
  return { status: "verified" };
}

export = { BetaRequestError, startRequest, verifyRequest };
