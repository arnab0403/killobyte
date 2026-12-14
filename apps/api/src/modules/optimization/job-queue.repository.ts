import crypto = require("node:crypto");
import mongodb = require("mongodb");
import optimizationRepository = require("./optimization.repository");
import type { CompressionResult } from "../image-compression/image-compression.types";
import type { ClaimedJob, JobError, JobImage, JobSource } from "./optimization.types";

const leaseDurationMs = 60_000;

// Returns the existing active job or creates one slot for this account atomically, remembering where
// its originals are read from.
async function enqueueJob(userId: string, sessionId: string, images: JobImage[], source: JobSource = "drive") {
  await optimizationRepository.expireStaleJobs(userId);
  const jobs = optimizationRepository.jobs();
  const activeJob = { userId, active: true as const };
  const now = new Date();

  try {
    const job = await jobs.findOneAndUpdate(activeJob, {
      $setOnInsert: {
        _id: crypto.randomUUID(),
        status: "queued",
        requested: images.length,
        images,
        succeeded: 0,
        failed: 0,
        results: [],
        startedAt: now,
        updatedAt: now,
        queue: { sessionId, leaseUntil: now },
        // Ordinary jobs keep their existing shape; only shared-folder jobs record a source.
        ...(source === "shared-folder" ? { source } : {}),
      },
    }, { upsert: true, returnDocument: "after", projection: { _id: 1 } });
    if (job) return job._id;
  } catch (error) {
    if (!(error instanceof mongodb.MongoServerError) || error.code !== 11000) throw error;
    const job = await jobs.findOne(activeJob, { projection: { _id: 1 } });
    if (job) return job._id;
  }
  throw new Error("The active compression job changed. Try again.");
}

// Claims the oldest available job, including a job abandoned by another worker.
async function claimNextJob(): Promise<ClaimedJob | null> {
  const now = new Date();
  const job = await optimizationRepository.jobs().findOneAndUpdate({
    status: { $in: ["queued", "running"] },
    "queue.leaseUntil": { $lte: now },
  }, {
    $set: {
      status: "running",
      "queue.leaseId": crypto.randomUUID(),
      "queue.leaseUntil": new Date(now.getTime() + leaseDurationMs),
      updatedAt: now,
    },
    $unset: { currentFileId: "" },
  }, { sort: { startedAt: 1 }, returnDocument: "after" });

  if (job?.images && job.queue?.leaseId) return { ...job, images: job.images, queue: { ...job.queue, leaseId: job.queue.leaseId } };
  return null;
}

// Fences every worker update against lease expiry and replacement.
function ownedJob(job: ClaimedJob) {
  return { _id: job._id, "queue.leaseId": job.queue.leaseId, "queue.leaseUntil": { $gt: new Date() } };
}

// Keeps the claim valid during lengthy image processing and Drive uploads.
async function renewLease(job: ClaimedJob) {
  const update = await optimizationRepository.jobs().updateOne(ownedJob(job), {
    $set: { "queue.leaseUntil": new Date(Date.now() + leaseDurationMs) },
  });
  return update.matchedCount === 1;
}

// Publishes the current image before its content is downloaded.
async function markCompressing(job: ClaimedJob, fileId: string) {
  const update = await optimizationRepository.jobs().updateOne(ownedJob(job), {
    $set: { currentFileId: fileId, updatedAt: new Date() },
  });
  return update.matchedCount === 1;
}

// Commits each image outcome and its counter together, once under the current lease.
async function saveOutcome(job: ClaimedJob, result: CompressionResult) {
  const update = await optimizationRepository.jobs().updateOne({
    ...ownedJob(job),
    currentFileId: result.sourceFileId,
    "results.sourceFileId": { $ne: result.sourceFileId },
  }, {
    $push: { results: result },
    $inc: result.success ? { succeeded: 1 } : { failed: 1 },
    $set: { updatedAt: new Date() },
    // The job is moving again, so any "waiting for the compressor" notice no longer applies.
    $unset: { currentFileId: "", notice: "" },
  });
  return update.modifiedCount === 1;
}

// Puts the job back in the queue for later without recording anything for the image in progress.
async function postponeJob(job: ClaimedJob, delayMs: number, notice: string) {
  const update = await optimizationRepository.jobs().updateOne(ownedJob(job), {
    // Any worker, including this one, can claim the job again once this time passes.
    $set: { "queue.leaseUntil": new Date(Date.now() + delayMs), notice, updatedAt: new Date() },
    $unset: { currentFileId: "" },
  });
  return update.matchedCount === 1;
}

// Closes the job and frees the account's slot, including when Drive access is lost.
function closeJob(job: ClaimedJob, succeeded: number, failed: number, error?: JobError) {
  const status = error || failed > 0 ? (succeeded > 0 ? "partial" : "failed") : "completed";
  const now = new Date();
  return optimizationRepository.jobs().updateOne(ownedJob(job), {
    $set: { status, finishedAt: now, updatedAt: now, ...(error ? { error } : {}) },
    $unset: { active: "", queue: "", currentFileId: "", notice: "" },
  });
}

export = { enqueueJob, claimNextJob, renewLease, markCompressing, saveOutcome, postponeJob, closeJob };
