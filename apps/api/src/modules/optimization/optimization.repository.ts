import databaseService = require("../database/database.service");
import crypto = require("node:crypto");
import type { CompressionResult, CompressionSuccess } from "../image-compression/image-compression.types";
import type { OptimizationJobRecord, OptimizationResultRecord } from "./optimization.types";

// Returns the per-image records used to keep totals safe across retries.
function results() {
  return databaseService.getDatabase().collection<OptimizationResultRecord>("optimizationResults");
}

// Returns the batch records used by the Activity and current-job screens.
function jobs() {
  return databaseService.getDatabase().collection<OptimizationJobRecord>("optimizationJobs");
}

// Prevents duplicate totals and supports lookups for gallery pages and recent jobs.
async function ensureIndexes() {
  await results().createIndex({ userId: 1, sourceFileId: 1 }, { unique: true });
  await results().createIndex({ userId: 1, outputFileId: 1 });
  await jobs().createIndex({ userId: 1, startedAt: -1 });
  await jobs().createIndex({ userId: 1, active: 1 }, { unique: true, partialFilterExpression: { active: true } });
  await jobs().createIndex({ status: 1, "queue.leaseUntil": 1, startedAt: 1 });
}

// Finds successful originals and copies associated with the current user's Drive page.
async function findOptimizedFileIds(userId: string, pageFileIds: string[]) {
  const optimizedFileIds = new Set<string>();
  if (pageFileIds.length === 0) return optimizedFileIds;

  const matches = await results().find({
    userId,
    $or: [
      { sourceFileId: { $in: pageFileIds } },
      { outputFileId: { $in: pageFileIds } },
    ],
  }).project<Pick<OptimizationResultRecord, "sourceFileId" | "outputFileId">>({
    _id: 0,
    sourceFileId: 1,
    outputFileId: 1,
  }).toArray();

  for (const { sourceFileId, outputFileId } of matches) {
    optimizedFileIds.add(sourceFileId);
    optimizedFileIds.add(outputFileId);
  }
  return optimizedFileIds;
}

// Opens a job before any image is downloaded or saved to Drive.
async function createJob(userId: string, requested: number) {
  const jobId = crypto.randomUUID();
  await jobs().insertOne({
    _id: jobId,
    userId,
    status: "running",
    active: true,
    requested,
    succeeded: 0,
    failed: 0,
    results: [],
    startedAt: new Date(),
    updatedAt: new Date(),
  });
  return jobId;
}

// Stores a result once it has either been saved and tracked or failed safely.
function appendJobResult(jobId: string, result: CompressionResult) {
  return jobs().updateOne(
    { _id: jobId },
    {
      $push: { results: result },
      $inc: result.success ? { succeeded: 1 } : { failed: 1 },
      $set: { updatedAt: new Date() },
    },
  );
}

// Replaces a prior saving for the same source image so reruns cannot add a second count.
function upsertSuccessfulImage(userId: string, jobId: string, result: CompressionSuccess) {
  const now = new Date();
  return results().updateOne(
    { userId, sourceFileId: result.sourceFileId },
    {
      $set: {
        outputFileId: result.outputFileId,
        originalBytes: result.originalBytes,
        optimizedBytes: result.optimizedBytes,
        bytesSaved: result.originalBytes - result.optimizedBytes,
        lastJobId: jobId,
        updatedAt: now,
      },
      $setOnInsert: { createdAt: now },
    },
    { upsert: true },
  );
}

// Calculates account totals from the unique saved copies instead of trusting a client counter.
async function calculateTotals(userId: string) {
  const [summary] = await results().aggregate<{ imagesOptimized: number; totalBytesSaved: number }>([
    { $match: { userId } },
    { $group: { _id: null, imagesOptimized: { $sum: 1 }, totalBytesSaved: { $sum: "$bytesSaved" } } },
  ]).toArray();
  return { imagesOptimized: summary?.imagesOptimized ?? 0, totalBytesSaved: summary?.totalBytesSaved ?? 0 };
}

// Marks a batch completed, partial, or failed using its stored per-image outcomes.
async function finishJob(jobId: string, interrupted: boolean) {
  const job = await jobs().findOne({ _id: jobId });
  if (!job) throw new Error("The optimization job could not be found.");
  const status = interrupted || job.failed > 0
    ? job.succeeded > 0 ? "partial" : "failed"
    : "completed";
  await jobs().updateOne({ _id: jobId }, {
    $set: { status, finishedAt: new Date(), updatedAt: new Date() },
    $unset: { active: "" },
  });
}

// Converts abandoned running jobs into failures after a long period without progress.
function expireStaleJobs(userId: string) {
  const cutoff = new Date(Date.now() - 60 * 60_000);
  return jobs().updateMany(
    { userId, status: "running", queue: { $exists: false }, updatedAt: { $lt: cutoff } },
    { $set: { status: "failed", finishedAt: new Date() }, $unset: { active: "" } },
  );
}

// Finds the most recent batch so the account endpoint can report its state.
async function findLatestJobByUser(userId: string) {
  await expireStaleJobs(userId);
  return jobs().find({ userId }).sort({ startedAt: -1 }).limit(1).next();
}

// Lists recent batches for one account without exposing another user's results.
async function findRecentJobsByUser(userId: string) {
  await expireStaleJobs(userId);
  return jobs().find({ userId }).sort({ startedAt: -1 }).limit(20).toArray();
}

// Resolves a job only for the account that submitted it.
async function findJobByUser(userId: string, jobId: string) {
  await expireStaleJobs(userId);
  return jobs().findOne({ _id: jobId, userId });
}

export = {
  ensureIndexes,
  findOptimizedFileIds,
  createJob,
  appendJobResult,
  upsertSuccessfulImage,
  calculateTotals,
  finishJob,
  jobs,
  expireStaleJobs,
  findJobByUser,
  findLatestJobByUser,
  findRecentJobsByUser,
};
