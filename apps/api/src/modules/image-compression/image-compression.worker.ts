import CompressorUnavailableError = require("../compressor/compressor-unavailable.error");
import driveCredentialService = require("../drive-credential/drive-credential.service");
import type { DriveConnection } from "../drive-credential/drive-credential.types";
import queueRepository = require("../optimization/job-queue.repository");
import optimizationService = require("../optimization/optimization.service");
import type { ClaimedJob } from "../optimization/optimization.types";
import driveRequest = require("../shared/drive-request");
import compressionRepository = require("./image-compression.repository");
import compressionService = require("./image-compression.service");
import type { OutputFolder } from "./image-compression.types";

const jobsPerProcess = 2;
const idlePollMs = 1000;
const heartbeatMs = 15_000;
const reconnectError = { message: "Reconnect Google Drive to retry the remaining images.", needsReconnect: true };

// A busy compressor frees up within seconds; an offline one usually needs longer, such as a reboot.
const busyRetryMs = 5_000;
const offlineRetryMs = 30_000;
const compressorNotice = "Waiting for the compressor. Compression will continue automatically.";

type ReadDriveConnection = (userId: string) => Promise<DriveConnection | null>;

// Pauses the job without failing the current image, so it resumes by itself once the compressor is back.
async function waitForCompressor(job: ClaimedJob, reason: "busy" | "offline") {
  const delayMs = reason === "busy" ? busyRetryMs : offlineRetryMs;
  console.warn(`Compressor ${reason}: job ${job._id} will retry in ${delayMs / 1000} s.`);
  await queueRepository.postponeJob(job, delayMs, compressorNotice);
}

// Processes the unrecorded images of a claimed job serially to bound memory use.
async function processClaimedJob(job: ClaimedJob, readDriveConnection: ReadDriveConnection) {
  const processed = new Set(job.results.map(
    // Keeps recorded successes and failures intact when another worker resumes the job.
    (result) => result.sourceFileId,
  ));
  let { succeeded, failed } = job;
  let outputFolder: OutputFolder | undefined;
  // Extends the claim during an individual image that takes longer than a polling interval.
  const heartbeat = setInterval(() => {
    void queueRepository.renewLease(job).catch(reportWorkerError);
  }, heartbeatMs);

  try {
    for (const image of job.images) {
      if (processed.has(image.id)) continue;
      // Re-reads the grant before each image so a disconnect takes effect during a batch.
      const connection = await readDriveConnection(job.userId);
      if (!connection?.canUpload) {
        console.warn(`Compression job ${job._id} stopped: the user has no usable Drive connection.`);
        await queueRepository.closeJob(job, succeeded, failed, reconnectError);
        return;
      }
      if (!(await queueRepository.markCompressing(job, image.id))) return;
      const { refreshToken } = connection;
      // Resolves the managed Drive folder only when an image has a smaller copy to save.
      async function readOutputFolder() {
        return (outputFolder ??= await compressionRepository.findOrCreateOutputFolder(refreshToken));
      }

      // Confirms ownership before writing a new copy, in case another worker reclaimed the job.
      async function checkLeaseBeforeSave() {
        if (!(await queueRepository.renewLease(job))) throw new Error("Compression job lease expired.");
      }

      let result;
      try {
        result = await compressionService.compressImage(
          refreshToken, image.id, readOutputFolder, checkLeaseBeforeSave, job.source ?? "drive",
        );
        if (result.success) {
          await optimizationService.trackSavedCopy(job.userId, job._id, result);
        }
      } catch (error) {
        if (error instanceof CompressorUnavailableError) {
          await waitForCompressor(job, error.reason);
          return;
        }
        if (!driveRequest.isDriveAuthorizationError(error)) throw error;
        console.warn(
          `Compression job ${job._id} stopped: Google rejected the Drive grant `
          + `(status ${driveRequest.readErrorStatus(error) ?? "none"}). The stored credential was cleared.`,
        );
        await driveCredentialService.forgetDriveConnection(job.userId, refreshToken);
        await queueRepository.closeJob(job, succeeded, failed, reconnectError);
        return;
      }
      if (!(await queueRepository.renewLease(job))) return;
      if (!(await queueRepository.saveOutcome(job, result))) return;
      if (result.success) succeeded += 1;
      else failed += 1;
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
  // Shows which API process took the job, since several servers sharing one database can each claim it.
  console.info(`Compression worker claimed job ${job._id}.`);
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
