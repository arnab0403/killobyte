import databaseService = require("../database/database.service");
import reportingDay = require("../shared/reporting-day");
import type { UploadOwner, UploadUsageRecord } from "./local-compression.types";

// Returns the daily size totals for images uploaded from a device.
function uploadUsage() {
  return databaseService.getDatabase().collection<UploadUsageRecord>("uploadCompressionUsage");
}

// Keeps one record per owner and day, and lets MongoDB delete expired IP-only records.
async function ensureIndexes() {
  await uploadUsage().createIndex({ day: 1, userId: 1, ip: 1 }, { unique: true });
  // Lets the admin dashboard total one account's uploads without scanning every day.
  await uploadUsage().createIndex({ userId: 1 });
  await uploadUsage().createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
}

// Adds one delivered image to its owner's totals for the current day.
function addCompressedUpload(owner: UploadOwner, originalBytes: number, optimizedBytes: number, now = new Date()) {
  return uploadUsage().updateOne(
    { day: reportingDay.readReportingDay(now), userId: owner.userId, ip: owner.ip },
    {
      $inc: { images: 1, originalBytes, optimizedBytes },
      $set: { updatedAt: now },
      $setOnInsert: {
        createdAt: now,
        ...(owner.userId === null ? { expiresAt: reportingDay.readAnonymousExpiry(now) } : {}),
      },
    },
    { upsert: true },
  );
}

export = { ensureIndexes, addCompressedUpload };
