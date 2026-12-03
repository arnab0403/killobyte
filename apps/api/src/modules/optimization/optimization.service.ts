import optimizationRepository = require("./optimization.repository");
import userRepository = require("../user/user.repository");
import type { CompressionResult } from "../image-compression/image-compression.types";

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
  if (result.success) {
    await optimizationRepository.upsertSuccessfulImage(userId, jobId, result);
    await syncUserTotals(userId);
  }
  await optimizationRepository.appendJobResult(jobId, result);
}

// Closes a batch even when an unexpected error stopped the remaining images.
function finishJob(jobId: string, interrupted: boolean) {
  return optimizationRepository.finishJob(jobId, interrupted);
}

// Reads the signed-in user's recent batch history for the Activity screen.
function listRecentJobs(userId: string) {
  return optimizationRepository.findRecentJobsByUser(userId);
}

export = { startJob, recordResult, syncUserTotals, finishJob, listRecentJobs };
