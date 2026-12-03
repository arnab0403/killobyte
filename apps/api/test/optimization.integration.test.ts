import assert = require("node:assert/strict");
import crypto = require("node:crypto");
import test = require("node:test");
import databaseService = require("../src/modules/database/database.service");
import authService = require("../src/modules/auth/auth.service");
import imageRepository = require("../src/modules/image/image.repository");
import imageService = require("../src/modules/image/image.service");
import compressionService = require("../src/modules/image-compression/image-compression.service");
import compressionWorker = require("../src/modules/image-compression/image-compression.worker");
import queueRepository = require("../src/modules/optimization/job-queue.repository");
import meService = require("../src/modules/me/me.service");
import optimizationRepository = require("../src/modules/optimization/optimization.repository");
import optimizationService = require("../src/modules/optimization/optimization.service");
import userRepository = require("../src/modules/user/user.repository");
import type { CompressionSuccess } from "../src/modules/image-compression/image-compression.types";

// Exercises job recovery, refresh-like reads, and account isolation against real MongoDB.
async function verifyQueuedCompression() {
  const images = [{ id: "queued-1", name: "First" }, { id: "queued-2", name: "Second" }, { id: "queued-3", name: "Third" }];
  const ids = await Promise.all([
    queueRepository.enqueueJob("google-one", "session-secret-reference", images),
    queueRepository.enqueueJob("google-one", "other-session", images),
  ]);
  const jobId = ids[0]!;
  assert.equal(ids[1], jobId);
  assert.equal(await optimizationService.readJob("google-two", jobId), null);
  assert.equal((await optimizationService.readJob("google-one", jobId))?.status, "queued");

  const firstClaim = await queueRepository.claimNextJob();
  assert.ok(firstClaim);
  assert.equal(await queueRepository.claimNextJob(), null);
  assert.equal(await queueRepository.markCompressing(firstClaim, "queued-1"), true);
  assert.equal(await queueRepository.saveOutcome(firstClaim, {
    success: false, sourceFileId: "queued-1", name: "First", error: "Unsupported image",
  }), true);
  // Simulates a worker exiting during the next image while its persisted results remain.
  assert.equal(await queueRepository.markCompressing(firstClaim, "queued-2"), true);
  await optimizationRepository.jobs().updateOne({ _id: jobId }, { $set: { "queue.leaseUntil": new Date(0) } });

  const compressImage = test.mock.method(
    compressionService,
    "compressImage",
    // Reads the same snapshot a refreshed page would while the worker is in an image.
    async (_token: string, imageId: string) => {
      const job = await optimizationService.readJob("google-one", jobId);
      assert.equal(job?.currentFileId, imageId);
      assert.equal(job?.images?.length, 3);
      assert.equal(job?.failed, 1);
      assert.equal(JSON.stringify(job).includes("session-secret-reference"), false);
      assert.equal(await queueRepository.markCompressing(firstClaim, imageId), false);
      return {
        success: true, sourceFileId: imageId, outputFileId: `copy-${imageId}`, name: `${imageId}.jpg`,
        webViewLink: null, originalBytes: 1000, optimizedBytes: 500, savingPercent: 50,
      } satisfies CompressionSuccess;
    },
  );
  try {
    // Supplies valid Drive permission without contacting Google in the integration test.
    async function readDriveAccess() {
      return { accessToken: "test", expiresAt: Date.now() + 60_000, canUpload: true };
    }

    assert.equal(await compressionWorker.runNextJob(readDriveAccess), true);
    assert.equal(compressImage.mock.callCount(), 2);
    const finished = await optimizationService.readJob("google-one", jobId);
    assert.equal(finished?.status, "partial");
    assert.equal(finished?.succeeded, 2);
    assert.equal(finished?.failed, 1);
    assert.equal(finished?.currentFileId, undefined);
    assert.equal(finished?.results.length, 3);
    assert.equal(await compressionWorker.runNextJob(readDriveAccess), false);
  } finally {
    compressImage.mock.restore();
  }
}

// Checks that gallery pages hide both saved file IDs only for the account that optimized them.
async function verifyGalleryFiltering() {
  const source = { id: "source-1", name: "original.jpg", mimeType: "image/jpeg" };
  const copy = { id: "copy-1", name: "photo.jpg", mimeType: "image/jpeg" };
  const failed = { id: "source-2", name: "broken.jpg", mimeType: "image/jpeg" };
  const fetchImagePage = test.mock.method(
    imageRepository,
    "fetchImagePage",
    // Separates the original and copy so each lookup has to match on its own.
    async (_accessToken: string, _pageSize: number, pageToken: string | undefined) => {
      if (pageToken === "copies") return { files: [copy], nextPageToken: "more" };
      return { files: [source, failed], nextPageToken: "copies" };
    },
  );

  try {
    const firstPage = await imageService.listImagePage("google-one", "test-token", undefined);
    assert.deepEqual(firstPage, {
      images: [{ ...failed, size: null, thumbnailLink: null }],
      nextPageToken: "copies",
    });
    const copyPage = await imageService.listImagePage("google-one", "test-token", "copies");
    assert.deepEqual(copyPage, { images: [], nextPageToken: "more" });

    const otherAccountPage = await imageService.listImagePage("google-two", "test-token", undefined);
    assert.deepEqual(otherAccountPage, {
      images: [
        { ...source, size: null, thumbnailLink: null },
        { ...failed, size: null, thumbnailLink: null },
      ],
      nextPageToken: "copies",
    });
  } finally {
    fetchImagePage.mock.restore();
  }
}

// Verifies that saved copies, reruns, failures, and users produce durable independent totals.
async function verifyOptimizationRecords() {
  const dbName = `killobyte_test_${crypto.randomUUID().replaceAll("-", "")}`;
  process.env.MONGODB_URI = process.env.TEST_MONGODB_URI || "mongodb://127.0.0.1:27017";
  process.env.MONGODB_DB_NAME = dbName;
  const { client } = await databaseService.connectDatabase();

  try {
    await optimizationRepository.ensureIndexes();
    await userRepository.upsertUser({ _id: "google-one", name: "One", email: "one@example.com", avatarUrl: "https://example.com/avatar.png" });
    await userRepository.upsertUser({ _id: "google-two", name: "Two", email: "two@example.com", avatarUrl: null });

    const firstCopy: CompressionSuccess = {
      success: true,
      sourceFileId: "source-1",
      outputFileId: "copy-1",
      name: "photo.jpg",
      webViewLink: null,
      originalBytes: 1000,
      optimizedBytes: 600,
      savingPercent: 40,
    };
    const firstJobId = await optimizationService.startJob("google-one", 2);
    await optimizationService.recordResult("google-one", firstJobId, firstCopy);
    await optimizationService.recordResult("google-one", firstJobId, {
      success: false,
      sourceFileId: "source-2",
      name: "broken.jpg",
      error: "Unsupported image",
    });
    await optimizationService.finishJob(firstJobId, false);

    const revisedJobId = await optimizationService.startJob("google-one", 1);
    await optimizationService.recordResult("google-one", revisedJobId, {
      ...firstCopy,
      outputFileId: "copy-1",
      optimizedBytes: 500,
      savingPercent: 50,
    });
    await optimizationService.finishJob(revisedJobId, false);

    const firstAccount = await meService.readAccount("google-one", undefined);
    const secondAccount = await meService.readAccount("google-two", undefined);
    const jobs = await optimizationService.listRecentJobs("google-one");

    assert.deepEqual(firstAccount?.stats, { imagesOptimized: 1, totalBytesSaved: 500 });
    assert.equal(firstAccount?.user.avatarUrl, "https://example.com/avatar.png");
    assert.equal(firstAccount?.currentJob?.status, "completed");
    assert.deepEqual(secondAccount?.stats, { imagesOptimized: 0, totalBytesSaved: 0 });
    assert.equal(firstAccount?.drive.status, "not-connected");
    assert.equal(authService.describeDriveAccess({ accessToken: "test", expiresAt: 0, canUpload: true }).status, "expired");
    assert.equal(authService.describeDriveAccess({ accessToken: "test", expiresAt: Date.now() + 60_000, canUpload: false }).status, "limited");
    assert.equal(jobs.length, 2);
    assert.equal(jobs[0]?.status, "completed");
    assert.equal(jobs[1]?.status, "partial");
    assert.equal(jobs[1]?.results.length, 2);
    await verifyGalleryFiltering();
    await verifyQueuedCompression();
  } finally {
    await client.db(dbName).dropDatabase();
    await client.close();
  }
}

test("optimization records keep totals and gallery filtering accurate across retries and users", verifyOptimizationRecords);
