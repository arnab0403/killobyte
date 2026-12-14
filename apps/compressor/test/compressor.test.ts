import assert = require("node:assert/strict");
import crypto = require("node:crypto");
import http = require("node:http");
import test = require("node:test");
import sharp = require("sharp");
import createApp = require("../src/app");
import type { AddressInfo } from "node:net";

const testSecret = crypto.randomBytes(32).toString("base64");

// Starts the real app on a random local port and returns its base URL with a way to stop it.
async function startCompressor(concurrency: number) {
  const server = createApp({ secret: testSecret, concurrency }).listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address() as AddressInfo;
  // Stops the server and any connections a test left open.
  async function stop() {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
  return { baseUrl: `http://127.0.0.1:${port}`, port, stop };
}

// Builds a noisy PNG, which is large as PNG and clearly smaller as JPEG.
function createNoisyPng() {
  const width = 256;
  const height = 256;
  return sharp(crypto.randomBytes(width * height * 3), { raw: { width, height, channels: 3 } }).png().toBuffer();
}

// Builds a tiny single-colour PNG, which PNG stores better than JPEG.
function createTinyPng() {
  return sharp({ create: { width: 8, height: 8, channels: 3, background: "#3366ff" } }).png().toBuffer();
}

// Sends one image the way the API will, with the shared secret unless a test leaves it out.
function postImage(baseUrl: string, body: Buffer, contentType: string, secret: string | null = testSecret) {
  const headers: Record<string, string> = { "Content-Type": contentType, "X-Request-Id": "test-request" };
  if (secret) headers.Authorization = `Bearer ${secret}`;
  return fetch(`${baseUrl}/v1/compress`, { method: "POST", headers, body: new Uint8Array(body) });
}

// Opens an upload that never finishes, so it keeps holding a compression slot.
function holdSlot(port: number) {
  const request = http.request({
    host: "127.0.0.1",
    port,
    path: "/v1/compress",
    method: "POST",
    headers: { Authorization: `Bearer ${testSecret}`, "Content-Type": "image/png", "Content-Length": "1000" },
  });
  // The test ends by closing the connection, which is expected to fail the request.
  request.on("error", () => undefined);
  request.write(Buffer.alloc(10));
  return request;
}

// Checks success, every refusal, the secret check and the busy answer against the real routes.
test("compressor answers the API contract", async (context) => {
  const compressor = await startCompressor(1);
  context.after(compressor.stop);

  await context.test("health reports capacity without a secret", async () => {
    const response = await fetch(`${compressor.baseUrl}/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: "ok", activeCompressions: 0, maxCompressions: 1 });
  });

  await context.test("missing or wrong secret is refused", async () => {
    const image = await createNoisyPng();
    assert.equal((await postImage(compressor.baseUrl, image, "image/png", null)).status, 401);
    assert.equal((await postImage(compressor.baseUrl, image, "image/png", "wrong-secret")).status, 401);
  });

  await context.test("a compressible image comes back as a smaller JPEG", async () => {
    const image = await createNoisyPng();
    const response = await postImage(compressor.baseUrl, image, "image/png");
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "image/jpeg");
    assert.equal(response.headers.get("x-request-id"), "test-request");

    const output = Buffer.from(await response.arrayBuffer());
    assert.equal(Number(response.headers.get("x-original-bytes")), image.length);
    assert.equal(Number(response.headers.get("x-output-bytes")), output.length);
    assert.ok(output.length < image.length);
    assert.equal((await sharp(output).metadata()).format, "jpeg");
  });

  await context.test("refusals use 4xx codes the API treats as final", async () => {
    const tiny = await postImage(compressor.baseUrl, await createTinyPng(), "image/png");
    assert.equal(tiny.status, 422);
    assert.equal((await tiny.json()).error, "NotSmaller");

    const corrupt = await postImage(compressor.baseUrl, crypto.randomBytes(2048), "image/png");
    assert.equal(corrupt.status, 422);
    assert.equal((await corrupt.json()).error, "CorruptImage");

    const gif = await sharp({ create: { width: 64, height: 64, channels: 3, background: "#ff0000" } }).gif().toBuffer();
    const unsupported = await postImage(compressor.baseUrl, gif, "image/png");
    assert.equal(unsupported.status, 422);
    assert.equal((await unsupported.json()).error, "UnsupportedFormat");

    const wrongType = await postImage(compressor.baseUrl, await createNoisyPng(), "text/plain");
    assert.equal(wrongType.status, 400);
  });

  await context.test("a full compressor answers 503 so the API retries later", async () => {
    const heldRequest = holdSlot(compressor.port);
    // Waits until the held upload has taken the only slot.
    await new Promise((resolve) => setTimeout(resolve, 100));

    const busy = await postImage(compressor.baseUrl, await createNoisyPng(), "image/png");
    assert.equal(busy.status, 503);
    assert.equal((await busy.json()).error, "CompressorBusy");

    heldRequest.destroy();
    // Waits for the server to see the closed connection and free the slot.
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.equal((await postImage(compressor.baseUrl, await createNoisyPng(), "image/png")).status, 200);
  });
});
