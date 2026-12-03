import util = require("node:util");
import type { Store } from "express-session";
import type { DriveAccess } from "../auth/auth.types";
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

type ReadDriveAccess = (sessionId: string, userId: string) => Promise<DriveAccess | undefined>;

// Processes the unrecorded images of a claimed job serially to bound memory use.
async function processClaimedJob(job: ClaimedJob, readDriveAccess: ReadDriveAccess) {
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
      const access = await readDriveAccess(job.queue.sessionId, job.userId);
      if (!access?.canUpload || access.expiresAt <= Date.now()) {
        await queueRepository.closeJob(job, succeeded, failed, reconnectError);
        return;
      }
      if (!(await queueRepository.markCompressing(job, image.id))) return;
      const { accessToken } = access;

      // Resolves the managed Drive folder only when an image has a smaller copy to save.
      async function readOutputFolder() {
        return (outputFolder ??= await compressionRepository.findOrCreateOutputFolder(accessToken));
      }

      // Confirms ownership before writing a new copy, in case another worker reclaimed the job.
      async function checkLeaseBeforeSave() {
        if (!(await queueRepository.renewLease(job))) throw new Error("Compression job lease expired.");
      }

      const result = await compressionService.compressImage(accessToken, image.id, readOutputFolder, checkLeaseBeforeSave);
      if (!(await queueRepository.renewLease(job))) return;
      if (result.success) await optimizationService.trackSavedCopy(job.userId, job._id, result);
      if (!(await queueRepository.saveOutcome(job, result))) return;
      if (result.success) succeeded += 1;
      else failed += 1;
    }
    await queueRepository.closeJob(job, succeeded, failed);
  } catch (error) {
    if (driveRequest.readErrorStatus(error) !== 401) throw error;
    await queueRepository.closeJob(job, succeeded, failed, reconnectError);
  } finally {
    clearInterval(heartbeat);
  }
}

// Runs one durable job without any dependency on the originating browser request.
async function runNextJob(readDriveAccess: ReadDriveAccess) {
  const job = await queueRepository.claimNextJob();
  if (!job) return false;
  await processClaimedJob(job, readDriveAccess);
  return true;
}

// Reports infrastructure errors while avoiding logging Drive or session credentials.
function reportWorkerError() {
  console.error("The compression worker could not complete its update. The job can be reclaimed after its lease expires.");
}

// Starts two independent worker slots backed by MongoDB claims.
function startCompressionWorker(store: Store) {
  const readSession = util.promisify(store.get.bind(store));

  // Reads the same encrypted Drive credentials used by signed-in HTTP requests.
  async function readDriveAccess(sessionId: string, userId: string) {
    const session = await readSession(sessionId);
    return session?.user?.id === userId ? session.driveAccess : undefined;
  }

  // Claims another job when the slot becomes free, backing off when the queue is empty.
  async function poll() {
    let delay = idlePollMs;
    try {
      if (await runNextJob(readDriveAccess)) delay = 0;
    } catch {
      reportWorkerError();
    } finally {
      setTimeout(poll, delay).unref();
    }
  }

  for (let slot = 0; slot < jobsPerProcess; slot += 1) void poll();
}

export = { startCompressionWorker, runNextJob };
