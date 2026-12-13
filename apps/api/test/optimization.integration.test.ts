import assert = require("node:assert/strict");
import crypto = require("node:crypto");
import test = require("node:test");
import databaseService = require("../src/modules/database/database.service");
import authService = require("../src/modules/auth/auth.service");
import CompressorUnavailableError = require("../src/modules/compressor/compressor-unavailable.error");
import driveCredentialRepository = require("../src/modules/drive-credential/drive-credential.repository");
import driveCredentialService = require("../src/modules/drive-credential/drive-credential.service");
import imageRepository = require("../src/modules/image/image.repository");
import imageService = require("../src/modules/image/image.service");
import compressionService = require("../src/modules/image-compression/image-compression.service");
import compressionWorker = require("../src/modules/image-compression/image-compression.worker");
import ipUsageRepository = require("../src/modules/ip-usage/ip-usage.repository");
import queueRepository = require("../src/modules/optimization/job-queue.repository");
import meService = require("../src/modules/me/me.service");
import optimizationRepository = require("../src/modules/optimization/optimization.repository");
import optimizationService = require("../src/modules/optimization/optimization.service");
import userRepository = require("../src/modules/user/user.repository");
import type { CompressionSuccess } from "../src/modules/image-compression/image-compression.types";

// Exercises job recovery with a persisted Drive grant and no browser session.
async function verifyQueuedCompression() {
  await driveCredentialService.storeRefreshToken("google-one", "test", [], true);
  const credential = await driveCredentialRepository.findCredential("google-one");
  assert.match(credential?.encryptedRefreshToken ?? "", /^v1\./);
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
    // Makes sure the worker can find the account's grant without a saved session.
    async function readDriveConnection(userId: string) {
      assert.equal(userId, "google-one");
      const connection = await driveCredentialService.readDriveConnection(userId);
      assert.deepEqual(connection, { refreshToken: "test", canUpload: true });
      return connection;
    }

    assert.equal(await compressionWorker.runNextJob(readDriveConnection), true);
    assert.equal(compressImage.mock.callCount(), 2);
    const finished = await optimizationService.readJob("google-one", jobId);
    assert.equal(finished?.status, "partial");
    assert.equal(finished?.succeeded, 2);
    assert.equal(finished?.failed, 1);
    assert.equal(finished?.currentFileId, undefined);
    assert.equal(finished?.results.length, 3);
    assert.equal(await compressionWorker.runNextJob(readDriveConnection), false);
  } finally {
    compressImage.mock.restore();
  }
}

// Verifies that a revoked grant stops the job and clears only the rejected credential.
async function verifyRevokedQueuedCompression() {
  const userId = "google-two";
  await driveCredentialService.storeRefreshToken(userId, "replaced", [], true);
  await driveCredentialService.storeRefreshToken(userId, "revoked", [], true);
  await driveCredentialService.forgetDriveConnection(userId, "replaced");
  assert.deepEqual(await driveCredentialService.readDriveConnection(userId), { refreshToken: "revoked", canUpload: true });

  const jobId = await queueRepository.enqueueJob(userId, "no-browser-session", [{ id: "queued-4", name: "Fourth" }]);
  const forgetDriveConnection = test.mock.method(driveCredentialService, "forgetDriveConnection");
  const compressImage = test.mock.method(
    compressionService,
    "compressImage",
    // Simulates Google's response when it refuses to refresh the stored grant.
    async () => {
      throw Object.assign(new Error("invalid_grant"), { response: { data: { error: "invalid_grant" } } });
    },
  );

  try {
    assert.equal(await compressionWorker.runNextJob(driveCredentialService.readDriveConnection), true);
    const job = await optimizationService.readJob(userId, jobId);
    assert.equal(job?.status, "failed");
    assert.equal(job?.error?.needsReconnect, true);
    assert.equal(forgetDriveConnection.mock.callCount(), 1);
    assert.deepEqual(forgetDriveConnection.mock.calls[0]?.arguments, [userId, "revoked"]);
    assert.equal(await driveCredentialService.readDriveConnection(userId), null);
    assert.deepEqual(await driveCredentialService.readDriveConnection("google-one"), { refreshToken: "test", canUpload: true });
  } finally {
    compressImage.mock.restore();
    forgetDriveConnection.mock.restore();
  }
}

// Verifies that an offline compressor pauses the job without failing images, and that it resumes afterwards.
async function verifyCompressorOutagePausesJob() {
  const userId = "google-three";
  await driveCredentialService.storeRefreshToken(userId, "outage", [], true);
  const jobId = await queueRepository.enqueueJob(userId, "no-browser-session", [{ id: "outage-1", name: "Outage" }]);

  const offline = test.mock.method(
    compressionService,
    "compressImage",
    // Simulates the home compressor being switched off.
    async () => {
      throw new CompressorUnavailableError("offline");
    },
  );
  try {
    assert.equal(await compressionWorker.runNextJob(driveCredentialService.readDriveConnection), true);
  } finally {
    offline.mock.restore();
  }

  const paused = await optimizationService.readJob(userId, jobId);
  assert.equal(paused?.status, "running");
  assert.equal(paused?.results.length, 0);
  assert.equal(paused?.failed, 0);
  assert.equal(paused?.currentFileId, undefined);
  assert.match(paused?.notice ?? "", /Waiting for the compressor/);
  // The job is held back for a while, so workers do not hammer an offline compressor.
  assert.equal(await queueRepository.claimNextJob(), null);

  await optimizationRepository.jobs().updateOne({ _id: jobId }, { $set: { "queue.leaseUntil": new Date(0) } });
  const online = test.mock.method(
    compressionService,
    "compressImage",
    // Simulates the compressor being back and the copy being saved.
    async (_token: string, imageId: string) => ({
      success: true, sourceFileId: imageId, outputFileId: `copy-${imageId}`, name: `${imageId}.jpg`,
      webViewLink: null, originalBytes: 1000, optimizedBytes: 400, savingPercent: 60,
    }) satisfies CompressionSuccess,
  );
  try {
    assert.equal(await compressionWorker.runNextJob(driveCredentialService.readDriveConnection), true);
  } finally {
    online.mock.restore();
  }

  const finished = await optimizationService.readJob(userId, jobId);
  assert.equal(finished?.status, "completed");
  assert.equal(finished?.succeeded, 1);
  assert.equal(finished?.notice, undefined);
}

// Checks that filling a gallery batch filters optimized originals and copies per account.
async function verifyGalleryFiltering() {
  const source = { id: "source-1", name: "original.jpg", mimeType: "image/jpeg" };
  const copy = { id: "copy-1", name: "photo.jpg", mimeType: "image/jpeg" };
  const failed = { id: "source-2", name: "broken.jpg", mimeType: "image/jpeg" };
  const fetchImagePage = test.mock.method(
    imageRepository,
    "fetchImagePage",
    // Separates the original and copy so each lookup has to match on its own.
    async (_refreshToken: string, pageSize: number, pageToken: string | undefined) => {
      assert.equal(pageSize, 100);
      if (pageToken === "copies") return { files: [copy], nextPageToken: null };
      assert.equal(pageToken, undefined);
      return { files: [source, failed], nextPageToken: "copies" };
    },
  );

  try {
    const firstPage = await imageService.listImagePage("google-one", "test-token", null);
    assert.deepEqual(firstPage, {
      images: [{ ...failed, size: null, thumbnailLink: null }],
      nextPageToken: null,
    });
    const otherAccountPage = await imageService.listImagePage("google-two", "test-token", null);
    assert.deepEqual(otherAccountPage, {
      images: [
        { ...source, size: null, thumbnailLink: null },
        { ...failed, size: null, thumbnailLink: null },
        { ...copy, size: null, thumbnailLink: null },
      ],
      nextPageToken: null,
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
  process.env.DRIVE_TOKEN_KEY = crypto.randomBytes(32).toString("base64");
  const { client } = await databaseService.connectDatabase();

  try {
    await optimizationRepository.ensureIndexes();
    await ipUsageRepository.ensureIndexes();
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

    const firstAccount = await meService.readAccount("google-one");
    const secondAccount = await meService.readAccount("google-two");
    const jobs = await optimizationService.listRecentJobs("google-one");

    assert.deepEqual(firstAccount?.stats, { imagesOptimized: 1, totalBytesSaved: 500 });
    assert.equal(firstAccount?.user.avatarUrl, "https://example.com/avatar.png");
    assert.equal(firstAccount?.currentJob?.status, "completed");
    assert.deepEqual(secondAccount?.stats, { imagesOptimized: 0, totalBytesSaved: 0 });
    assert.equal(firstAccount?.drive.status, "not-connected");
    assert.equal(authService.describeDriveConnection(null).status, "not-connected");
    assert.equal(authService.describeDriveConnection({ refreshToken: "test", canUpload: false }).status, "limited");
    assert.equal(authService.describeDriveConnection({ refreshToken: "test", canUpload: true }).status, "connected");
    assert.equal(jobs.length, 2);
    assert.equal(jobs[0]?.status, "completed");
    assert.equal(jobs[1]?.status, "partial");
    assert.equal(jobs[1]?.results.length, 2);
    await verifyGalleryFiltering();
    await verifyQueuedCompression();
    await verifyRevokedQueuedCompression();
    await verifyCompressorOutagePausesJob();
    assert.equal(await client.db(dbName).collection("freeCompressionUsage").countDocuments(), 0);
  } finally {
    await client.db(dbName).dropDatabase();
    await client.close();
  }
}

test("optimization records keep totals and gallery filtering accurate across retries and users", verifyOptimizationRecords);
