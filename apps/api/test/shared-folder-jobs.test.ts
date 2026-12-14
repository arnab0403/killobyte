import assert = require("node:assert/strict");
import test = require("node:test");
import sharp = require("sharp");
import compressionController = require("../src/modules/image-compression/image-compression.controller");
import compressionRepository = require("../src/modules/image-compression/image-compression.repository");
import compressionService = require("../src/modules/image-compression/image-compression.service");
import driveRequest = require("../src/modules/shared/drive-request");
import sharedFoldersRepository = require("../src/modules/shared-folders/shared-folders.repository");
import sharedFoldersService = require("../src/modules/shared-folders/shared-folders.service");
import type { SharedImageRecord } from "../src/modules/shared-folders/shared-folders.types";

const outputFolder = { id: "optimise-folder", name: "optimise" };

// Makes a small noisy PNG that a JPEG copy will always beat in size, so a compression run saves a copy.
function makeNoisyPng() {
  const width = 64;
  const height = 64;
  const pixels = Buffer.alloc(width * height * 3);
  for (let index = 0; index < pixels.length; index += 1) pixels[index] = Math.floor(Math.random() * 256);
  return sharp(pixels, { raw: { width, height, channels: 3 } }).png().toBuffer();
}

// Runs a test with the repositories swapped for fakes, putting the real ones back afterwards.
async function withFakes(run: (calls: string[]) => Promise<void>) {
  const realCompression = { ...compressionRepository };
  const realShared = { ...sharedFoldersRepository };
  const calls: string[] = [];
  try {
    await run(calls);
  } finally {
    Object.assign(compressionRepository, realCompression);
    Object.assign(sharedFoldersRepository, realShared);
  }
}

// Confirms shared-folder jobs are accepted only while the trial is on, and unknown sources are refused.
function verifyJobSourceGate() {
  const previous = process.env.SHARED_FOLDER_TRIAL_ENABLED;
  try {
    delete process.env.SHARED_FOLDER_TRIAL_ENABLED;
    assert.equal(compressionController.readJobSource({ images: [] }), "drive");
    assert.equal(compressionController.readJobSource({ source: "drive" }), "drive");
    assert.equal(compressionController.readJobSource({ source: "shared-folder" }), null);
    process.env.SHARED_FOLDER_TRIAL_ENABLED = "true";
    assert.equal(compressionController.readJobSource({ source: "shared-folder" }), "shared-folder");
    assert.equal(compressionController.readJobSource({ source: "anything-else" }), null);
  } finally {
    if (previous === undefined) delete process.env.SHARED_FOLDER_TRIAL_ENABLED;
    else process.env.SHARED_FOLDER_TRIAL_ENABLED = previous;
  }
}

// Confirms a job selection is accepted only when every image is the user's, with names taken from the index.
async function verifySelectionOwnership() {
  await withFakes(async () => {
    // Pretends the user's index holds "a" and "b".
    sharedFoldersRepository.findUserImages = async (_userId, fileIds) =>
      fileIds.filter((id) => id === "a" || id === "b").map((fileId) => ({ fileId, name: `${fileId}-indexed.jpg` }) as SharedImageRecord);
    assert.deepEqual(await sharedFoldersService.resolveSharedJobImages("user", ["a", "b"]), [
      { id: "a", name: "a-indexed.jpg" },
      { id: "b", name: "b-indexed.jpg" },
    ]);
    assert.equal(await sharedFoldersService.resolveSharedJobImages("user", ["a", "someone-elses"]), null);
  });
}

// Confirms a shared-folder image is read through the service account and saved with the user's own grant.
async function verifySharedOriginalsUseServiceAccount() {
  const original = await makeNoisyPng();
  await withFakes(async (calls) => {
    // Records which account read the original, and fails loudly if the user's grant is used for reading.
    sharedFoldersRepository.fetchSharedFileDetails = async (fileId) => {
      calls.push(`service-account details ${fileId}`);
      return { name: "beach.png", mimeType: "image/png", size: String(original.length) };
    };
    sharedFoldersRepository.downloadSharedFile = async (fileId) => {
      calls.push(`service-account download ${fileId}`);
      return original;
    };
    compressionRepository.fetchFileDetails = async () => assert.fail("the user's grant must not read shared originals");
    compressionRepository.downloadFile = async () => assert.fail("the user's grant must not read shared originals");
    // Records the upload, which must use the user's refresh token.
    compressionRepository.saveCompressedImage = async (refreshToken, upload) => {
      calls.push(`user upload with ${refreshToken} as ${upload.fileName}`);
      return { id: "copy-1", name: upload.fileName, webViewLink: null };
    };

    const result = await compressionService.compressImage("user-token", "beach", async () => outputFolder, undefined, "shared-folder");
    assert.equal(result.success, true);
    assert.deepEqual(calls, [
      "service-account details beach",
      "service-account download beach",
      "user upload with user-token as beach-optimised.jpg",
    ]);
  });
}

// Confirms a rejected service-account request fails only that image and is never mistaken for the user's grant
// being revoked, which would delete their Drive connection.
async function verifyServiceAccountErrorsStayPerImage() {
  await withFakes(async () => {
    sharedFoldersRepository.fetchSharedFileDetails = async () => {
      throw Object.assign(new Error("invalid_grant"), { status: 401, response: { status: 401, data: { error: "invalid_grant" } } });
    };
    const result = await compressionService.compressImage("user-token", "beach", async () => outputFolder, undefined, "shared-folder");
    assert.equal(result.success, false);

    await assert.rejects(sharedFoldersService.fetchSharedOriginalDetails("beach"), (error: unknown) => {
      assert.equal(driveRequest.isDriveAuthorizationError(error), false);
      return true;
    });
  });
}

// Confirms ordinary jobs still read originals with the user's own grant, exactly as before.
async function verifyOrdinaryJobsUnchanged() {
  await withFakes(async (calls) => {
    compressionRepository.fetchFileDetails = async (refreshToken, fileId) => {
      calls.push(`user details ${fileId} with ${refreshToken}`);
      return { name: "doc.gif", mimeType: "image/gif", size: "10" };
    };
    sharedFoldersRepository.fetchSharedFileDetails = async () => assert.fail("ordinary jobs must not use the service account");
    const result = await compressionService.compressImage("user-token", "doc", async () => outputFolder);
    assert.equal(result.success, false);
    assert.deepEqual(calls, ["user details doc with user-token"]);
  });
}

test("shared-folder jobs are accepted only while the trial is on", verifyJobSourceGate);
test("a shared-folder selection must belong entirely to the user", verifySelectionOwnership);
test("shared originals are read by the service account and saved with the user's grant", verifySharedOriginalsUseServiceAccount);
test("service-account errors fail one image and never look like a revoked user grant", verifyServiceAccountErrorsStayPerImage);
test("ordinary jobs still read originals with the user's own grant", verifyOrdinaryJobsUnchanged);
