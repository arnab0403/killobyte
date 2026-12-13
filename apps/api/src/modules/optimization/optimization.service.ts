import optimizationRepository = require("./optimization.repository");
import userRepository = require("../user/user.repository");
import type { CompressionResult, CompressionSuccess } from "../image-compression/image-compression.types";
import type { OptimizationJobRecord } from "./optimization.types";

// Opens a persisted batch so its progress survives the browser request.
function startJob(userId: string, requested: number) {
  return optimizationRepository.createJob(userId, requested);
}

// Rebuilds profile counters from one record per source image, repairing interrupted updates.
async function syncUserTotals(userId: string) {
  const totals = await optimizationRepository.calculateTotals(userId);
  await userRepository.updateTotals(userId, totals.imagesOptimized, totals.totalBytesSaved);
  return totals;
}

// Tracks only successfully saved copies and then records the image's job outcome.
async function recordResult(userId: string, jobId: string, result: CompressionResult) {
  if (result.success) await trackSavedCopy(userId, jobId, result);
  await optimizationRepository.appendJobResult(jobId, result);
}

// Reuses the same successful-copy tracking for synchronous and queued compression.
async function trackSavedCopy(userId: string, jobId: string, result: CompressionSuccess) {
  await optimizationRepository.upsertSuccessfulImage(userId, jobId, result);
  await syncUserTotals(userId);
}

// Closes a batch even when an unexpected error stopped the remaining images.
function finishJob(jobId: string, interrupted: boolean) {
  return optimizationRepository.finishJob(jobId, interrupted);
}

// Reads the signed-in user's recent batch history for the Activity screen.
async function listRecentJobs(userId: string) {
  const jobs = await optimizationRepository.findRecentJobsByUser(userId);
  return jobs.map(describeJob);
}

// Exposes progress and history without returning the internal session ID or lease.
function describeJob({ _id, status, requested, succeeded, failed, results, startedAt, finishedAt }: OptimizationJobRecord) {
  return { _id, status, requested, succeeded, failed, results, startedAt, finishedAt };
}

// Reads the selected images and the latest stored progress for a single owned job.
async function readJob(userId: string, jobId: string) {
  const job = await optimizationRepository.findJobByUser(userId, jobId);
  if (!job) return null;
  return { ...describeJob(job), images: job.images, currentFileId: job.currentFileId, error: job.error, notice: job.notice };
}

export = { startJob, recordResult, syncUserTotals, finishJob, listRecentJobs, trackSavedCopy, readJob };
