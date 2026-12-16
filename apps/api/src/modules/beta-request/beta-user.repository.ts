import betaUserSchema = require("./beta-user.schema");
import type { BetaApplication } from "./beta-request.types";

const duplicateKeyErrorCode = 11000;

type IssueCodeInput = {
  application: BetaApplication;
  codeHash: string;
  codeExpiresAt: Date;
  ip: string;
  now: Date;
  cooldownMs: number;
  sendCount: number;
  sendWindowStartedAt: Date;
};

// Creates the unique-email and per-IP indexes before any submission is accepted.
function ensureIndexes() {
  return betaUserSchema.betaUserModel().createIndexes();
}

// Loads the stored record for one email address, whether pending or verified.
function findByEmail(email: string) {
  return betaUserSchema.betaUserModel().findOne({ email }).lean();
}

// Loads one person's record by its ID.
function findById(userId: string) {
  return betaUserSchema.betaUserModel().findById(userId).lean();
}

// Counts the addresses this IP has asked codes for since the given time.
function countRequestsFromIp(ip: string, since: Date) {
  return betaUserSchema.betaUserModel().countDocuments({ ip, lastCodeSentAt: { $gte: since } });
}

// Saves the form submission with a fresh code, unless a code was sent less than the cooldown ago.
// The cooldown is part of the query, so two simultaneous submissions cannot both send a code.
async function issueCode(input: IssueCodeInput) {
  const { application, codeHash, codeExpiresAt, ip, now, cooldownMs, sendCount, sendWindowStartedAt } = input;
  const cooldownEndsBefore = new Date(now.getTime() - cooldownMs);
  try {
    await betaUserSchema.betaUserModel().updateOne(
      { email: application.email, status: "pending", lastCodeSentAt: { $lte: cooldownEndsBefore } },
      {
        $set: {
          fullName: application.fullName,
          githubUsername: application.githubUsername,
          wantsToContribute: application.wantsToContribute,
          ip,
          codeHash,
          codeExpiresAt,
          failedAttempts: 0,
          lastCodeSentAt: now,
          sendCount,
          sendWindowStartedAt,
        },
        $setOnInsert: { requestedAt: now, verifiedAt: null, confirmationSentAt: null, adminNotifiedAt: null },
      },
      { upsert: true },
    );
    return "issued" as const;
  } catch (error) {
    // The upsert tried to create a second record for this email, so the existing one is still cooling down.
    if (typeof error === "object" && error !== null && "code" in error && error.code === duplicateKeyErrorCode) {
      return "cooldown" as const;
    }
    throw error;
  }
}

// Lets the visitor ask again straight away when the code email could not be delivered.
function releaseCodeAfterSendFailure(email: string, codeHash: string) {
  return betaUserSchema.betaUserModel().updateOne(
    { email, codeHash },
    { $set: { codeHash: null, codeExpiresAt: null, lastCodeSentAt: new Date(0) }, $inc: { sendCount: -1 } },
  );
}

// Spends one of the allowed attempts and returns the record as it was, or null when no attempt can be made.
// Spending the attempt in the same query keeps parallel guesses from exceeding the limit.
function consumeAttempt(email: string, now: Date, maxAttempts: number) {
  return betaUserSchema.betaUserModel().findOneAndUpdate(
    { email, status: "pending", codeHash: { $ne: null }, codeExpiresAt: { $gt: now }, failedAttempts: { $lt: maxAttempts } },
    { $inc: { failedAttempts: 1 } },
    { returnDocument: "before" },
  ).lean();
}

// Marks the user verified once and returns the record; any repeat call for the same code returns null.
function markVerified(email: string, codeHash: string, now: Date) {
  return betaUserSchema.betaUserModel().findOneAndUpdate(
    { email, status: "pending", codeHash },
    { $set: { status: "verified", verifiedAt: now, codeHash: null, codeExpiresAt: null } },
    { returnDocument: "after" },
  ).lean();
}

// Remembers which emails were delivered, so a missed one can be found and followed up by hand.
function recordDeliveries(email: string, deliveries: { confirmationSentAt?: Date; adminNotifiedAt?: Date }) {
  return betaUserSchema.betaUserModel().updateOne({ email }, { $set: deliveries });
}

// Reserves the access email for a verified person who has none yet, or returns null when there is nothing to send.
// The check and the reservation are one query, so parallel clicks cannot both send.
function claimAccessEmail(userId: string, now: Date, claimLifetimeMs: number) {
  const staleBefore = new Date(now.getTime() - claimLifetimeMs);
  return betaUserSchema.betaUserModel().findOneAndUpdate(
    {
      _id: userId,
      status: "verified",
      accessGrantedAt: null,
      $or: [{ accessEmailStartedAt: null }, { accessEmailStartedAt: { $lte: staleBefore } }],
    },
    { $set: { accessEmailStartedAt: now } },
    { returnDocument: "after" },
  ).lean();
}

// Lets an admin try again straight away after the access email failed.
function releaseAccessEmail(userId: string) {
  return betaUserSchema.betaUserModel().updateOne({ _id: userId }, { $set: { accessEmailStartedAt: null } });
}

// Records that the access email was accepted for delivery.
function markAccessGranted(userId: string, grantedAt: Date) {
  return betaUserSchema.betaUserModel().updateOne({ _id: userId }, { $set: { accessGrantedAt: grantedAt } });
}

export = {
  ensureIndexes,
  findByEmail,
  findById,
  claimAccessEmail,
  releaseAccessEmail,
  markAccessGranted,
  countRequestsFromIp,
  issueCode,
  releaseCodeAfterSendFailure,
  consumeAttempt,
  markVerified,
  recordDeliveries,
};
