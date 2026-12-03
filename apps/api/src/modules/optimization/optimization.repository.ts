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

// Prevents duplicate per-image totals and supports recent jobs by user.
async function ensureIndexes() {
  await results().createIndex({ userId: 1, sourceFileId: 1 }, { unique: true });
  await jobs().createIndex({ userId: 1, startedAt: -1 });
}

// Opens a job before any image is downloaded or saved to Drive.
async function createJob(userId: string, requested: number) {
  const jobId = crypto.randomUUID();
  await jobs().insertOne({
    _id: jobId,
    userId,
    status: "running",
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
  await jobs().updateOne({ _id: jobId }, { $set: { status, finishedAt: new Date(), updatedAt: new Date() } });
}

// Converts abandoned running jobs into failures after a long period without progress.
function expireStaleJobs(userId: string) {
  const cutoff = new Date(Date.now() - 60 * 60_000);
  return jobs().updateMany(
    { userId, status: "running", updatedAt: { $lt: cutoff } },
    { $set: { status: "failed", finishedAt: new Date() } },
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

export = {
  ensureIndexes,
  createJob,
  appendJobResult,
  upsertSuccessfulImage,
  calculateTotals,
  finishJob,
  findLatestJobByUser,
  findRecentJobsByUser,
};
