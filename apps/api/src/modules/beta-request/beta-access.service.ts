import emailService = require("../email/email.service");
import betaUserRepository = require("./beta-user.repository");
import type { BetaUserRecord, GrantAccessOutcome } from "./beta-request.types";

// Longer than an email request can take, so a retry never overlaps an email that is still being sent.
const sendClaimLifetimeMs = 60_000;

// Sends the welcome written for how this person joined: as a beta user, or as a contributor too.
function sendAccessEmail({ email, fullName, wantsToContribute }: BetaUserRecord) {
  return emailService.sendTemplatedEmail({
    to: email,
    subject: wantsToContribute ? "You're in! Welcome to the Killobyte beta and the team" : "You're in! Your Killobyte beta access is ready",
    templateName: wantsToContribute ? "beta-access-contributor" : "beta-access-user",
    values: { name: fullName, email },
  });
}

// Explains why a request could not be claimed for sending.
async function explainUnclaimedAccess(userId: string): Promise<GrantAccessOutcome> {
  const record = await betaUserRepository.findById(userId);
  if (!record) return { status: "not-found" };
  if (record.status !== "verified") return { status: "not-verified" };
  return record.accessGrantedAt ? { status: "already-granted" } : { status: "in-progress" };
}

// Emails one verified person that their access is ready. Access counts as given only once the email was
// accepted for delivery, so a failed email can be tried again and a double click never sends two.
async function grantAccess(userId: string): Promise<GrantAccessOutcome> {
  const now = new Date();
  const record = await betaUserRepository.claimAccessEmail(userId, now, sendClaimLifetimeMs);
  if (!record) return explainUnclaimedAccess(userId);

  try {
    await sendAccessEmail(record);
  } catch (error) {
    console.error("Beta access email failed:", error instanceof Error ? error.message : "Unknown error");
    await betaUserRepository.releaseAccessEmail(userId);
    return { status: "email-failed" };
  }
  await betaUserRepository.markAccessGranted(userId, new Date());
  return { status: "granted" };
}

export = { grantAccess };
