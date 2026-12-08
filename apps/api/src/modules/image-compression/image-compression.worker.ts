import driveCredentialService = require("../drive-credential/drive-credential.service");
import type { DriveConnection } from "../drive-credential/drive-credential.types";
import queueRepository = require("../optimization/job-queue.repository");
import optimizationService = require("../optimization/optimization.service");
import type { ClaimedJob } from "../optimization/optimization.types";
import driveRequest = require("../shared/drive-request");
import compressionRepository = require("./image-compression.repository");
import compressionService = require("./image-compression.service");
import ipUsageService = require("../ip-usage/ip-usage.service");
import userRepository = require("../user/user.repository");
import type { OutputFolder } from "./image-compression.types";

const jobsPerProcess = 2;
const idlePollMs = 1000;
const heartbeatMs = 15_000;
const reconnectError = { message: "Reconnect Google Drive to retry the remaining images.", needsReconnect: true };
const upgradeError = { message: ipUsageService.quotaMessage, needsReconnect: false, needsUpgrade: true };

type ReadDriveConnection = (userId: string) => Promise<DriveConnection | null>;

// Processes the unrecorded images of a claimed job serially to bound memory use.
async function processClaimedJob(job: ClaimedJob, readDriveConnection: ReadDriveConnection) {
  const processed = new Set(job.results.map(
    // Keeps recorded successes and failures intact when another worker resumes the job.
    (result) => result.sourceFileId,
  ));
  let { succeeded, failed } = job;
  let outputFolder: OutputFolder | undefined;
  let currentReservation: Awaited<ReturnType<typeof ipUsageService.beginCompression>> = null;

  // Extends the claim during an individual image that takes longer than a polling interval.
  const heartbeat = setInterval(() => {
    void queueRepository.renewLease(job).catch(reportWorkerError);
    void ipUsageService.renewCompression(currentReservation).catch(reportWorkerError);
  }, heartbeatMs);

  try {
    for (const image of job.images) {
      if (processed.has(image.id)) continue;
      // Re-reads the grant before each image so a disconnect takes effect during a batch.
      const connection = await readDriveConnection(job.userId);
      if (!connection?.canUpload) {
        await queueRepository.closeJob(job, succeeded, failed, reconnectError);
        return;
      }
      if (!(await queueRepository.markCompressing(job, image.id))) return;
      const { refreshToken } = connection;
      if (!job.clientIp) {
        await queueRepository.closeJob(job, succeeded, failed, { message: "Restart this job to apply the free allowance.", needsReconnect: false });
        return;
      }
      const user = await userRepository.findUserById(job.userId);
      let reservation: Awaited<ReturnType<typeof ipUsageService.beginCompression>>;
      try {
        reservation = await ipUsageService.beginCompression(job.clientIp, user?.plan === "premium", `${job._id}:${image.id}`);
        currentReservation = reservation;
      } catch (error) {
        if (!(error instanceof ipUsageService.FreeQuotaExceededError)) throw error;
        await queueRepository.closeJob(job, succeeded, failed, upgradeError);
        return;
      }

      // Resolves the managed Drive folder only when an image has a smaller copy to save.
      async function readOutputFolder() {
        return (outputFolder ??= await compressionRepository.findOrCreateOutputFolder(refreshToken));
      }

      // Confirms ownership before writing a new copy, in case another worker reclaimed the job.
      async function checkLeaseBeforeSave() {
        if (!(await queueRepository.renewLease(job))) throw new Error("Compression job lease expired.");
        if (!(await ipUsageService.renewCompression(reservation))) throw new Error("Free compression reservation expired.");
      }

      let result;
      try {
        result = await compressionService.compressImage(refreshToken, image.id, readOutputFolder, checkLeaseBeforeSave);
        if (result.success) {
          await ipUsageService.completeCompression(reservation);
          await optimizationService.trackSavedCopy(job.userId, job._id, result);
        } else {
          await ipUsageService.cancelCompression(reservation);
        }
      } catch (error) {
        await ipUsageService.cancelCompression(reservation);
        if (!driveRequest.isDriveAuthorizationError(error)) throw error;
        await driveCredentialService.forgetDriveConnection(job.userId, refreshToken);
        await queueRepository.closeJob(job, succeeded, failed, reconnectError);
        return;
      }
      if (!(await queueRepository.renewLease(job))) return;
      if (!(await queueRepository.saveOutcome(job, result))) return;
      if (result.success) succeeded += 1;
      else failed += 1;
      currentReservation = null;
    }
    await queueRepository.closeJob(job, succeeded, failed);
  } finally {
    clearInterval(heartbeat);
  }
}

// Runs one durable job without any dependency on the originating browser request.
async function runNextJob(readDriveConnection: ReadDriveConnection) {
  const job = await queueRepository.claimNextJob();
  if (!job) return false;
  await processClaimedJob(job, readDriveConnection);
  return true;
}

// Reports infrastructure errors while avoiding logging Drive or session credentials.
function reportWorkerError() {
  console.error("The compression worker could not complete its update. The job can be reclaimed after its lease expires.");
}

// Starts two worker slots that use persisted job claims and per-user Drive grants.
function startCompressionWorker() {
  // Claims another job when the slot becomes free, backing off when the queue is empty.
  async function poll() {
    let delay = idlePollMs;
    try {
      if (await runNextJob(driveCredentialService.readDriveConnection)) delay = 0;
    } catch {
      reportWorkerError();
    } finally {
      setTimeout(poll, delay).unref();
    }
  }

  for (let slot = 0; slot < jobsPerProcess; slot += 1) void poll();
}

export = { startCompressionWorker, runNextJob };
