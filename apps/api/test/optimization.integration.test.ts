import assert = require("node:assert/strict");
import crypto = require("node:crypto");
import test = require("node:test");
import databaseService = require("../src/modules/database/database.service");
import authService = require("../src/modules/auth/auth.service");
import meService = require("../src/modules/me/me.service");
import optimizationRepository = require("../src/modules/optimization/optimization.repository");
import optimizationService = require("../src/modules/optimization/optimization.service");
import userRepository = require("../src/modules/user/user.repository");
import type { CompressionSuccess } from "../src/modules/image-compression/image-compression.types";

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
  } finally {
    await client.db(dbName).dropDatabase();
    await client.close();
  }
}

test("optimization records remain accurate across retries and users", verifyOptimizationRecords);
