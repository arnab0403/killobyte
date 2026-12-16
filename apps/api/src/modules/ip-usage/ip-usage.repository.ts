import ipUsageSchema = require("./ip-usage.schema");
import reportingDay = require("../shared/reporting-day");

const freeLimit = 10;
const reservationLifetimeMs = 30 * 60_000;

// Creates the unique IP indexes before any visitor or quota writes are accepted.
async function ensureIndexes() {
  await Promise.all([
    ipUsageSchema.freeCompressionUsageModel().createIndexes(),
    ipUsageSchema.visitorIpModel().createIndexes(),
    ipUsageSchema.dailyVisitModel().createIndexes(),
  ]);
}

// Records a website visitor once while retaining the date of their latest visit.
function recordVisitor(ip: string, now = new Date()) {
  return ipUsageSchema.visitorIpModel().updateOne(
    { ip },
    { $setOnInsert: { ip, firstSeenAt: now }, $set: { lastSeenAt: now } },
    { upsert: true },
  );
}

// Counts an IP address once per India calendar day, however many pages it loads that day.
function recordDailyVisit(ip: string, now = new Date()) {
  return ipUsageSchema.dailyVisitModel().updateOne(
    { day: reportingDay.readReportingDay(now), ip },
    {
      $inc: { visits: 1 },
      $set: { lastSeenAt: now },
      $setOnInsert: { firstSeenAt: now, expiresAt: reportingDay.readAnonymousExpiry(now) },
    },
    { upsert: true },
  );
}

// Counts the visitor documents, each of which has a unique IP address.
function countUniqueVisitors() {
  return ipUsageSchema.visitorIpModel().countDocuments();
}

// Names the current UTC day, because the free allowance starts again every day at UTC midnight.
function readCurrentDay(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

// Starts a new day's count for this IP once its stored count belongs to an earlier day.
// Live reservations are kept, so an image that is still compressing across midnight can finish.
function startNewDayIfNeeded(ip: string, today: string, now: Date) {
  return ipUsageSchema.freeCompressionUsageModel().updateOne(
    { ip, day: { $ne: today } },
    { $set: { day: today, count: 0, completedKeys: [], updatedAt: now } },
  );
}

// Reads today's completed compressions and active reservations for one IP address.
async function readFreeUsage(ip: string) {
  const usage = await ipUsageSchema.freeCompressionUsageModel().findOne({ ip }).lean();
  const now = Date.now();
  // A count from an earlier day no longer applies.
  const used = usage?.day === readCurrentDay() ? usage.count : 0;
  const pending = usage?.reservations.filter((reservation) => reservation.expiresAt.getTime() > now).length ?? 0;
  return { used, remaining: Math.max(0, freeLimit - used - pending) };
}

// Reserves one of today's ten free slots atomically across browser requests and workers.
async function reserveFreeCompression(ip: string, key: string) {
  const model = ipUsageSchema.freeCompressionUsageModel();
  const now = new Date();
  const today = readCurrentDay(now);
  await model.updateOne(
    { ip },
    { $setOnInsert: { ip, day: today, count: 0, reservations: [], completedKeys: [], createdAt: now, updatedAt: now } },
    { upsert: true },
  );
  await startNewDayIfNeeded(ip, today, now);
  await model.updateOne({ ip }, { $pull: { reservations: { expiresAt: { $lte: now } } } });

  const existing = await model.findOne({ ip, completedKeys: key }).lean();
  if (existing) return "already-counted" as const;
  const activeReservations = {
    $filter: { input: "$reservations", as: "reservation", cond: { $gt: ["$$reservation.expiresAt", now] } },
  };
  const reserved = await model.findOneAndUpdate(
    {
      ip,
      completedKeys: { $ne: key },
      "reservations.key": { $ne: key },
      $expr: { $lt: [{ $add: ["$count", { $size: activeReservations }] }, freeLimit] },
    },
    [{ $set: {
      reservations: { $concatArrays: [activeReservations, [{ key, expiresAt: new Date(now.getTime() + reservationLifetimeMs) }]] },
      updatedAt: now,
    } }],
    { returnDocument: "after", updatePipeline: true },
  );
  if (reserved) return "reserved" as const;

  // A second worker may have reserved or completed the same image while this one waited.
  const matching = await model.findOne({ ip, $or: [{ completedKeys: key }, { "reservations.key": key }] }).lean();
  if (matching?.completedKeys.includes(key)) return "already-counted" as const;
  if (matching) return "reserved" as const;
  return "limit-reached" as const;
}

// Turns one completed reservation into a counted compression only once.
async function completeFreeCompression(ip: string, key: string) {
  const model = ipUsageSchema.freeCompressionUsageModel();
  const update = await model.updateOne(
    { ip, "reservations.key": key, completedKeys: { $ne: key } },
    {
      $inc: { count: 1 },
      $pull: { reservations: { key } },
      $addToSet: { completedKeys: key },
      $set: { updatedAt: new Date() },
    },
  );
  if (update.modifiedCount === 1) return true;
  return Boolean(await model.exists({ ip, completedKeys: key }));
}

// Extends a live reservation while a large image is still being processed.
async function renewFreeCompression(ip: string, key: string) {
  const now = new Date();
  const update = await ipUsageSchema.freeCompressionUsageModel().updateOne(
    { ip, "reservations.key": key },
    { $set: { "reservations.$.expiresAt": new Date(now.getTime() + reservationLifetimeMs), updatedAt: now } },
  );
  return update.matchedCount === 1;
}

// Gives an unused slot back when compression fails or cannot produce a smaller image.
function releaseFreeCompression(ip: string, key: string) {
  return ipUsageSchema.freeCompressionUsageModel().updateOne(
    { ip },
    { $pull: { reservations: { key } }, $set: { updatedAt: new Date() } },
  );
}

export = { freeLimit, ensureIndexes, recordVisitor, recordDailyVisit, countUniqueVisitors, readFreeUsage, reserveFreeCompression, completeFreeCompression, renewFreeCompression, releaseFreeCompression };
