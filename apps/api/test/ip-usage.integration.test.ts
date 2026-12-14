import assert = require("node:assert/strict");
import crypto = require("node:crypto");
import http = require("node:http");
import test = require("node:test");
import express = require("express");
import sharp = require("sharp");
import databaseService = require("../src/modules/database/database.service");
import clientIp = require("../src/modules/ip-usage/client-ip");
import repository = require("../src/modules/ip-usage/ip-usage.repository");
import usageSchema = require("../src/modules/ip-usage/ip-usage.schema");
import service = require("../src/modules/ip-usage/ip-usage.service");
import createLocalCompressionRouter = require("../src/modules/local-compression/local-compression.routes");
import type { Request } from "express";
import type { AddressInfo } from "node:net";

const testProxySecret = crypto.randomBytes(32).toString("hex");

// Models the socket address Express sees when requests arrive through the Docker gateway.
function readIpFromGateway(headers: Record<string, string>) {
  const request = {
    socket: { remoteAddress: "::ffff:172.17.0.1" },
    // Supplies only the headers read by the IP helper.
    get(name: string) {
      return headers[name];
    },
  } as Request;
  return clientIp.readClientIp(request);
}

// Confirms that proxy authentication keeps different visitor IPs distinct behind one gateway.
function verifyProxyClientIp() {
  const previousSecret = process.env.WEB_PROXY_SHARED_SECRET;
  const previousNodeEnvironment = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = "production";
    delete process.env.WEB_PROXY_SHARED_SECRET;
    assert.equal(readIpFromGateway({ "x-killobyte-client-ip": "192.0.2.10" }), null);
    assert.equal(readIpFromGateway({}), null);

    process.env.WEB_PROXY_SHARED_SECRET = testProxySecret;
    assert.equal(readIpFromGateway({}), null);
    assert.equal(readIpFromGateway({ "x-killobyte-client-ip": "192.0.2.10" }), null);
    assert.equal(readIpFromGateway({ "x-killobyte-client-ip": "192.0.2.10", "x-killobyte-proxy-secret": "incorrect" }), null);
    const authenticatedHeaders = { "x-killobyte-proxy-secret": testProxySecret };
    assert.equal(readIpFromGateway({ ...authenticatedHeaders, "x-killobyte-client-ip": "192.0.2.10" }), "192.0.2.10");
    assert.equal(readIpFromGateway({ ...authenticatedHeaders, "x-killobyte-client-ip": "2001:db8::11" }), "2001:db8::11");
    assert.equal(readIpFromGateway({ ...authenticatedHeaders, "x-killobyte-client-ip": "invalid" }), null);

    delete process.env.WEB_PROXY_SHARED_SECRET;
    process.env.NODE_ENV = "development";
    assert.equal(readIpFromGateway({}), "172.17.0.1");
  } finally {
    if (previousSecret === undefined) delete process.env.WEB_PROXY_SHARED_SECRET;
    else process.env.WEB_PROXY_SHARED_SECRET = previousSecret;
    if (previousNodeEnvironment === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnvironment;
  }
}

// Returns a local address where nothing is listening, standing in for a home compressor that is switched off.
async function findClosedAddress() {
  const placeholder = http.createServer().listen(0, "127.0.0.1");
  await new Promise((resolve) => placeholder.once("listening", resolve));
  const { port } = placeholder.address() as AddressInfo;
  await new Promise((resolve) => placeholder.close(resolve));
  return `http://127.0.0.1:${port}`;
}

// Confirms an offline home compressor gives a clear 503 and does not use up the visitor's free allowance.
async function verifyOfflineCompressorKeepsAllowance(url: string, headers: Record<string, string>, image: Buffer) {
  const compressorNames = ["COMPRESSOR_MODE", "COMPRESSOR_URL", "COMPRESSOR_SECRET"] as const;
  const previous = Object.fromEntries(compressorNames.map((name) => [name, process.env[name]]));
  try {
    process.env.COMPRESSOR_MODE = "remote";
    process.env.COMPRESSOR_URL = await findClosedAddress();
    process.env.COMPRESSOR_SECRET = crypto.randomBytes(32).toString("base64");

    const offline = await fetch(url, { method: "POST", headers, body: new Uint8Array(image) });
    assert.equal(offline.status, 503);
    assert.equal((await offline.json() as { error: string }).error, "CompressorUnavailable");
    assert.equal((await service.readCompressionAllowance("192.0.2.20", false)).used, 0);
  } finally {
    for (const name of compressorNames) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
  }
}

// Confirms the real upload route blocks the eleventh image and lets a premium account continue.
async function verifyUploadLimit() {
  const previousSecret = process.env.WEB_PROXY_SHARED_SECRET;
  process.env.WEB_PROXY_SHARED_SECRET = testProxySecret;
  process.env.WEB_ORIGIN = "http://localhost:3000";
  const app = express();
  // Supplies a paid account only for the last request in this focused route test.
  app.use((request, _response, next) => {
    if (request.get("x-test-plan") === "premium") {
      request.authUser = { id: "premium-user", name: "Premium", email: "premium@example.com", avatarUrl: null, plan: "premium" };
    }
    next();
  });
  app.use("/api/local-compression", createLocalCompressionRouter());
  const server = app.listen(0, "127.0.0.1");

  try {
    await new Promise<void>((resolve, reject) => {
      server.once("listening", resolve);
      server.once("error", reject);
    });
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("The test server did not start.");
    const url = `http://127.0.0.1:${address.port}/api/local-compression`;
    const image = await sharp({ create: { width: 200, height: 200, channels: 3, background: "#ff0000" } })
      .png({ compressionLevel: 0 }).toBuffer();
    const headers = { Origin: "http://localhost:3000", "Content-Type": "image/png", "X-Killobyte-Client-IP": "192.0.2.20" };
    const unverified = await fetch(url, { method: "POST", headers, body: image });
    assert.equal(unverified.status, 503);
    await unverified.arrayBuffer();
    const proxyHeaders = { ...headers, "X-Killobyte-Proxy-Secret": testProxySecret };

    await verifyOfflineCompressorKeepsAllowance(url, proxyHeaders, image);

    for (let index = 0; index < 10; index += 1) {
      const response = await fetch(url, { method: "POST", headers: proxyHeaders, body: image });
      assert.equal(response.status, 200);
      await response.arrayBuffer();
    }
    const blocked = await fetch(url, { method: "POST", headers: proxyHeaders, body: image });
    assert.equal(blocked.status, 402);
    assert.equal((await blocked.json() as { error: string }).error, "FreeQuotaExceeded");

    const premium = await fetch(url, { method: "POST", headers: { ...proxyHeaders, "X-Test-Plan": "premium" }, body: image });
    assert.equal(premium.status, 200);
    await premium.arrayBuffer();
    assert.equal((await service.readCompressionAllowance("192.0.2.20", false)).used, 10);
  } finally {
    if (previousSecret === undefined) delete process.env.WEB_PROXY_SHARED_SECRET;
    else process.env.WEB_PROXY_SHARED_SECRET = previousSecret;
    if (server.listening) {
      await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    }
  }
}

// Exercises unique visitors and the daily free limit against an isolated MongoDB database.
async function verifyIpUsage() {
  const dbName = `killobyte_test_${crypto.randomUUID().replaceAll("-", "")}`;
  process.env.MONGODB_URI = process.env.TEST_MONGODB_URI || "mongodb://127.0.0.1:27017";
  process.env.MONGODB_DB_NAME = dbName;
  const { client } = await databaseService.connectDatabase();

  try {
    await repository.ensureIndexes();
    await Promise.all([
      service.recordVisitor("192.0.2.10"),
      service.recordVisitor("192.0.2.10"),
      service.recordVisitor("192.0.2.11"),
    ]);
    assert.equal(await service.countUniqueVisitors(), 2);

    const attempts = await Promise.allSettled(Array.from({ length: 20 }, (_, index) =>
      service.beginCompression("192.0.2.10", false, `image-${index}`),
    ));
    const reserved = attempts.flatMap((attempt) => attempt.status === "fulfilled" && attempt.value ? [attempt.value] : []);
    assert.equal(reserved.length, 10, String(attempts.find((attempt) => attempt.status === "rejected")?.reason));
    assert.equal(attempts.filter((attempt) => attempt.status === "rejected" && attempt.reason instanceof service.FreeQuotaExceededError).length, 10);
    assert.deepEqual(await service.readCompressionAllowance("192.0.2.10", false), { plan: "free", used: 0, limit: 10, remaining: 0 });

    const first = reserved[0];
    assert.ok(first);
    assert.equal(await service.renewCompression(first), true);
    await service.cancelCompression(first);
    const replacement = await service.beginCompression("192.0.2.10", false, "replacement");
    assert.ok(replacement);
    await Promise.all([...reserved.slice(1), replacement].map(service.completeCompression));
    await service.completeCompression(replacement);
    assert.deepEqual(await service.readCompressionAllowance("192.0.2.10", false), { plan: "free", used: 10, limit: 10, remaining: 0 });
    await assert.rejects(service.beginCompression("192.0.2.10", false, "eleventh"), service.FreeQuotaExceededError);

    // Moves the full count to an earlier day, as if the visitor came back the next day.
    await usageSchema.freeCompressionUsageModel().updateOne({ ip: "192.0.2.10" }, { $set: { day: "2000-01-01" } });
    assert.deepEqual(await service.readCompressionAllowance("192.0.2.10", false), { plan: "free", used: 0, limit: 10, remaining: 10 });
    const nextDay = await service.beginCompression("192.0.2.10", false, "next-day");
    assert.ok(nextDay);
    await service.completeCompression(nextDay);
    assert.deepEqual(await service.readCompressionAllowance("192.0.2.10", false), { plan: "free", used: 1, limit: 10, remaining: 9 });

    assert.equal(await service.beginCompression("192.0.2.10", true), null);
    assert.deepEqual(await service.readCompressionAllowance("192.0.2.10", true), { plan: "premium", used: 0, limit: null, remaining: null });
    assert.equal((await service.readCompressionAllowance("192.0.2.11", false)).remaining, 10);
    await verifyUploadLimit();
  } finally {
    await client.db(dbName).dropDatabase();
    await client.close();
  }
}

test("only authenticated proxy requests can supply the visitor IP", verifyProxyClientIp);
test("unique visitor IPs and free compression slots are durable and shared", verifyIpUsage);
