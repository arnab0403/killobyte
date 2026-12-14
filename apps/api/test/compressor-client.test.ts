import assert = require("node:assert/strict");
import crypto = require("node:crypto");
import test = require("node:test");
import express = require("express");
import sharp = require("sharp");
import compressorService = require("../src/modules/compressor/compressor.service");
import compressorSettings = require("../src/modules/compressor/compressor.settings");
import CompressorUnavailableError = require("../src/modules/compressor/compressor-unavailable.error");
import driveImageRepository = require("../src/modules/image-compression/image-compression.repository");
import driveCompressionService = require("../src/modules/image-compression/image-compression.service");
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

const testSecret = crypto.randomBytes(32).toString("base64");
const compressorEnvironmentNames = ["COMPRESSOR_MODE", "COMPRESSOR_URL", "COMPRESSOR_SECRET", "COMPRESSOR_TIMEOUT_MS"];

type FakeAnswer = { status: number; body?: unknown; delayMs?: number };
type ReceivedRequest = { authorization: string | undefined; contentType: string | undefined; requestId: string | undefined; bytes: number };

// Builds a noisy PNG, which is large as PNG and clearly smaller as JPEG.
function createNoisyPng() {
  const width = 128;
  const height = 128;
  return sharp(crypto.randomBytes(width * height * 3), { raw: { width, height, channels: 3 } }).png().toBuffer();
}

// Starts a stand-in for the home compressor that replies with the queued answers in order.
async function startFakeCompressor(answers: FakeAnswer[]) {
  const received: ReceivedRequest[] = [];
  const app = express();
  // Records what the API sent and replies with the next queued answer.
  app.post("/v1/compress", express.raw({ type: "*/*", limit: "10mb" }), async (request, response) => {
    received.push({
      authorization: request.get("authorization"),
      contentType: request.get("content-type"),
      requestId: request.get("x-request-id"),
      bytes: Buffer.isBuffer(request.body) ? request.body.length : 0,
    });
    const answer = answers.shift() ?? { status: 500 };
    if (answer.delayMs) await new Promise((resolve) => setTimeout(resolve, answer.delayMs));
    if (answer.status === 503) response.set("Retry-After", "0");
    if (Buffer.isBuffer(answer.body)) response.status(answer.status).type("image/jpeg").send(answer.body);
    else response.status(answer.status).json(answer.body ?? {});
  });

  const server: Server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address() as AddressInfo;
  // Stops the stand-in, including requests a timeout test left open.
  async function stop() {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
  return { url: `http://127.0.0.1:${port}`, received, stop };
}

// Points the API at a remote compressor for one test.
function useRemoteCompressor(url: string, timeoutMs = 2000) {
  process.env.COMPRESSOR_MODE = "remote";
  process.env.COMPRESSOR_URL = url;
  process.env.COMPRESSOR_SECRET = testSecret;
  process.env.COMPRESSOR_TIMEOUT_MS = String(timeoutMs);
}

// Restores the compressor settings that were in place before the tests ran.
function restoreEnvironment(saved: Record<string, string | undefined>) {
  for (const name of compressorEnvironmentNames) {
    const value = saved[name];
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
}

// Checks how the API reads every answer the home compressor can give.
test("compressor client", async (context) => {
  const savedEnvironment = Object.fromEntries(compressorEnvironmentNames.map((name) => [name, process.env[name]]));
  context.afterEach(() => restoreEnvironment(savedEnvironment));
  const image = await createNoisyPng();

  await context.test("a compressed copy is returned with the secret, type and request ID sent", async () => {
    const jpeg = Buffer.from("fake-jpeg-bytes");
    const fake = await startFakeCompressor([{ status: 200, body: jpeg }]);
    try {
      useRemoteCompressor(fake.url);
      const outcome = await compressorService.compressImage(image, "image/png");
      assert.deepEqual(outcome, { status: "compressed", bytes: jpeg });
      assert.equal(fake.received[0]?.authorization, `Bearer ${testSecret}`);
      assert.equal(fake.received[0]?.contentType, "image/png");
      assert.equal(fake.received[0]?.bytes, image.length);
      assert.match(fake.received[0]?.requestId ?? "", /^[\da-f-]{36}$/);
    } finally {
      await fake.stop();
    }
  });

  await context.test("a refusal is final and keeps the compressor's message", async () => {
    const fake = await startFakeCompressor([{ status: 422, body: { error: "NotSmaller", message: "A compressed copy would not be smaller." } }]);
    try {
      useRemoteCompressor(fake.url);
      const outcome = await compressorService.compressImage(image, "image/png");
      assert.deepEqual(outcome, { status: "rejected", message: "A compressed copy would not be smaller." });
      assert.equal(fake.received.length, 1);
    } finally {
      await fake.stop();
    }
  });

  await context.test("a busy compressor is retried until a slot frees up", async () => {
    const jpeg = Buffer.from("after-waiting");
    const fake = await startFakeCompressor([{ status: 503 }, { status: 503 }, { status: 200, body: jpeg }]);
    try {
      useRemoteCompressor(fake.url);
      assert.deepEqual(await compressorService.compressImage(image, "image/png"), { status: "compressed", bytes: jpeg });
      assert.equal(fake.received.length, 3);
    } finally {
      await fake.stop();
    }
  });

  await context.test("a compressor that stays busy is reported as busy after three attempts", async () => {
    const fake = await startFakeCompressor([{ status: 503 }, { status: 503 }, { status: 503 }, { status: 503 }]);
    try {
      useRemoteCompressor(fake.url);
      assert.deepEqual(await compressorService.compressImage(image, "image/png"), { status: "unavailable", reason: "busy" });
      assert.equal(fake.received.length, 3);
    } finally {
      await fake.stop();
    }
  });

  await context.test("a wrong secret does not blame the image", async () => {
    const fake = await startFakeCompressor([{ status: 401, body: { error: "Unauthorized" } }]);
    try {
      useRemoteCompressor(fake.url);
      assert.deepEqual(await compressorService.compressImage(image, "image/png"), { status: "unavailable", reason: "offline" });
    } finally {
      await fake.stop();
    }
  });

  await context.test("an unreachable compressor is reported as offline", async () => {
    const fake = await startFakeCompressor([]);
    await fake.stop();
    useRemoteCompressor(fake.url);
    assert.deepEqual(await compressorService.compressImage(image, "image/png"), { status: "unavailable", reason: "offline" });
  });

  await context.test("a compressor that never answers times out as offline", async () => {
    const fake = await startFakeCompressor([{ status: 200, body: Buffer.from("too-late"), delayMs: 5000 }]);
    try {
      useRemoteCompressor(fake.url, 1000);
      const startedAt = Date.now();
      assert.deepEqual(await compressorService.compressImage(image, "image/png"), { status: "unavailable", reason: "offline" });
      assert.ok(Date.now() - startedAt < 3000);
    } finally {
      await fake.stop();
    }
  });

  await context.test("local mode still compresses in this process", async () => {
    delete process.env.COMPRESSOR_MODE;
    const outcome = await compressorService.compressImage(image, "image/png");
    assert.equal(outcome.status, "compressed");
    if (outcome.status === "compressed") assert.equal((await sharp(outcome.bytes).metadata()).format, "jpeg");

    const tiny = await sharp({ create: { width: 8, height: 8, channels: 3, background: "#3366ff" } }).png().toBuffer();
    assert.deepEqual(await compressorService.compressImage(tiny, "image/png"), {
      status: "rejected",
      message: "A compressed copy would not be smaller.",
    });
  });

  await context.test("Drive images wait for an offline compressor, fail on a refusal, and save on success", async () => {
    // Stands in for Google Drive: one PNG to read, and a save that records the uploaded copy.
    const fetchFileDetails = test.mock.method(driveImageRepository, "fetchFileDetails", async () => ({
      name: "holiday.png", mimeType: "image/png", size: String(image.length), appProperties: null,
    }));
    const downloadFile = test.mock.method(driveImageRepository, "downloadFile", async () => image);
    const saveCompressedImage = test.mock.method(driveImageRepository, "saveCompressedImage", async () => ({
      id: "copy-id", name: "holiday-optimised.jpg", webViewLink: null,
    }));
    const readOutputFolder = async () => ({ id: "folder-id", name: "optimise" });

    const fake = await startFakeCompressor([
      { status: 422, body: { error: "NotSmaller", message: "A compressed copy would not be smaller." } },
      { status: 200, body: Buffer.from("smaller") },
    ]);
    try {
      useRemoteCompressor(await (async () => {
        const closed = await startFakeCompressor([]);
        await closed.stop();
        return closed.url;
      })());
      await assert.rejects(driveCompressionService.compressImage("token", "drive-file", readOutputFolder), CompressorUnavailableError);

      useRemoteCompressor(fake.url);
      const refused = await driveCompressionService.compressImage("token", "drive-file", readOutputFolder);
      assert.deepEqual(refused, {
        success: false, sourceFileId: "drive-file", name: "holiday.png", error: "A compressed copy would not be smaller.",
      });

      const saved = await driveCompressionService.compressImage("token", "drive-file", readOutputFolder);
      assert.equal(saved.success, true);
      assert.equal(fake.received[1]?.contentType, "image/png");
      assert.equal(saveCompressedImage.mock.callCount(), 1);
      assert.equal(saveCompressedImage.mock.calls[0]?.arguments[1].bytes.toString(), "smaller");
    } finally {
      await fake.stop();
      fetchFileDetails.mock.restore();
      downloadFile.mock.restore();
      saveCompressedImage.mock.restore();
    }
  });

  await context.test("broken settings stop startup", () => {
    process.env.COMPRESSOR_MODE = "elsewhere";
    assert.throws(() => compressorSettings.assertCompressorConfigured(), /COMPRESSOR_MODE/);

    useRemoteCompressor("http://10.77.0.2:6001");
    process.env.COMPRESSOR_SECRET = "too-short";
    assert.throws(() => compressorSettings.assertCompressorConfigured(), /COMPRESSOR_SECRET/);

    useRemoteCompressor("ftp://10.77.0.2:6001");
    assert.throws(() => compressorSettings.assertCompressorConfigured(), /COMPRESSOR_URL/);

    useRemoteCompressor("http://10.77.0.2:6001");
    assert.equal(compressorSettings.assertCompressorConfigured(), "remote (http://10.77.0.2:6001)");
  });
});
