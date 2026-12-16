import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { isAdminEmail } from "../lib/config";
import { signSession, signSignInAttempt, verifySession, verifySignInAttempt } from "../lib/auth/token";

const admin = { email: "owner@example.com", name: "Owner" };

// Starts every test from the same valid settings.
beforeEach(() => {
  process.env.ADMIN_EMAILS = " Owner@Example.com , second@example.com";
  process.env.ADMIN_SESSION_SECRET = "a".repeat(32);
});

test("only listed emails are admins, and an empty list admits nobody", () => {
  assert.equal(isAdminEmail("owner@example.com"), true);
  assert.equal(isAdminEmail("stranger@example.com"), false);
  assert.equal(isAdminEmail("example.com"), false);
  for (const emptyList of ["", " , ,"]) {
    process.env.ADMIN_EMAILS = emptyList;
    assert.equal(isAdminEmail("owner@example.com"), false);
    assert.equal(isAdminEmail(""), false);
  }
});

test("a session works until its email leaves the allowlist", async () => {
  const token = await signSession(admin);
  assert.deepEqual(await verifySession(token), admin);
  process.env.ADMIN_EMAILS = "second@example.com";
  assert.equal(await verifySession(token), null);
});

test("missing, altered, differently signed and wrong-purpose tokens are refused", async () => {
  const token = await signSession(admin);
  const [header, payload, signature] = token.split(".");
  const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(payload, "base64url").toString()), name: "Other" })).toString("base64url");
  const unsigned = Buffer.from(JSON.stringify({ alg: "none" })).toString("base64url");
  for (const bad of [undefined, "", "nonsense", `${header}.${forged}.${signature}`, `${unsigned}.${payload}.`]) {
    assert.equal(await verifySession(bad), null);
  }
  const attempt = { state: "s", nonce: "n", codeVerifier: "v" };
  const attemptToken = await signSignInAttempt(attempt);
  assert.deepEqual(await verifySignInAttempt(attemptToken), attempt);
  assert.equal(await verifySession(attemptToken), null);
  assert.equal(await verifySignInAttempt(token), null);

  process.env.ADMIN_SESSION_SECRET = "b".repeat(32);
  assert.equal(await verifySession(token), null);
});

test("a short signing secret is rejected", async () => {
  process.env.ADMIN_SESSION_SECRET = "short";
  await assert.rejects(async () => signSession(admin), /at least 32/);
});
