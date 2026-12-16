import crypto = require("node:crypto");
import ipUsageRepository = require("./ip-usage.repository");
import userRepository = require("../user/user.repository");

const quotaMessage = "You've compressed your 10 free images for today. Please try again tomorrow.";

// Marks requests that cannot use another free compression slot.
class FreeQuotaExceededError extends Error {
  constructor() {
    super(quotaMessage);
    this.name = "FreeQuotaExceededError";
  }
}

// Tracks a visit whether or not the visitor signs in, and keeps a signed-in account's latest IP address current.
async function recordVisitor(ip: string, userId?: string, now = new Date()) {
  await Promise.all([
    ipUsageRepository.recordVisitor(ip, now),
    ipUsageRepository.recordDailyVisit(ip, now),
    userId ? userRepository.updateLastIp(userId, ip, now) : undefined,
  ]);
}

// Reports the number of distinct IP addresses that have visited the website.
function countUniqueVisitors() {
  return ipUsageRepository.countUniqueVisitors();
}

// Returns the shared IP allowance, or an unlimited status for a premium account.
async function readCompressionAllowance(ip: string, isPremium: boolean) {
  if (isPremium) return { plan: "premium" as const, used: 0, limit: null, remaining: null };
  const { used, remaining } = await ipUsageRepository.readFreeUsage(ip);
  return { plan: "free" as const, used, limit: ipUsageRepository.freeLimit, remaining };
}

// Claims one free slot before work starts, using a stable key when a job is retried.
async function beginCompression(ip: string, isPremium: boolean, key: string = crypto.randomUUID()) {
  if (isPremium) return null;
  const outcome = await ipUsageRepository.reserveFreeCompression(ip, key);
  if (outcome === "limit-reached") throw new FreeQuotaExceededError();
  return { ip, key, alreadyCounted: outcome === "already-counted" };
}

// Counts a successful image while preserving the same count on a job retry.
async function completeCompression(reservation: Awaited<ReturnType<typeof beginCompression>>) {
  if (!reservation || reservation.alreadyCounted) return;
  if (!(await ipUsageRepository.completeFreeCompression(reservation.ip, reservation.key))) {
    throw new Error("The free compression reservation expired. Retry the image.");
  }
}

// Keeps a claimed free slot valid while image processing or upload is active.
function renewCompression(reservation: Awaited<ReturnType<typeof beginCompression>>) {
  if (!reservation || reservation.alreadyCounted) return Promise.resolve(true);
  return ipUsageRepository.renewFreeCompression(reservation.ip, reservation.key);
}

// Releases a slot if no smaller image was delivered or saved.
async function cancelCompression(reservation: Awaited<ReturnType<typeof beginCompression>>) {
  if (reservation && !reservation.alreadyCounted) {
    await ipUsageRepository.releaseFreeCompression(reservation.ip, reservation.key);
  }
}

export = { quotaMessage, FreeQuotaExceededError, recordVisitor, countUniqueVisitors, readCompressionAllowance, beginCompression, completeCompression, renewCompression, cancelCompression };
