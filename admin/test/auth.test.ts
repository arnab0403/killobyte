import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { isSignInBlocked, recordFailedSignIn } from "../lib/auth/attempt-limit";
import { matchesAdminCredentials } from "../lib/auth/credentials";
import { signSession, verifySession } from "../lib/auth/token";

const password = "correct-horse-battery";

// Starts every test from the same valid settings.
beforeEach(() => {
  process.env.ADMIN_ID = "owner";
  process.env.ADMIN_PASSWORD = password;
  process.env.ADMIN_SESSION_SECRET = "a".repeat(32);
});

test("only the exact ID and password are accepted", () => {
  assert.equal(matchesAdminCredentials("owner", password), true);
  for (const [adminId, typed] of [["owner", "wrong"], ["other", password], ["", ""], ["owner", ""], ["owner", password.toUpperCase()]]) {
    assert.equal(matchesAdminCredentials(adminId, typed), false);
  }
});

test("missing or short settings never let anyone in", async () => {
  process.env.ADMIN_PASSWORD = "";
  assert.throws(() => matchesAdminCredentials("owner", ""), /ADMIN_PASSWORD must be set/);
  process.env.ADMIN_PASSWORD = "short";
  assert.throws(() => matchesAdminCredentials("owner", "short"), /at least 12/);
  process.env.ADMIN_PASSWORD = password;
  process.env.ADMIN_SESSION_SECRET = "short";
  await assert.rejects(async () => signSession(), /at least 32/);
});

test("a session ends when the ID, password or secret changes", async () => {
  const token = await signSession();
  assert.deepEqual(await verifySession(token), { adminId: "owner" });
  for (const [name, changed] of [["ADMIN_ID", "someone"], ["ADMIN_PASSWORD", "another-password"], ["ADMIN_SESSION_SECRET", "b".repeat(32)]]) {
    const original = process.env[name];
    process.env[name] = changed;
    assert.equal(await verifySession(token), null);
    process.env[name] = original;
  }
});

test("missing, altered and unsigned sessions are refused", async () => {
  const [header, payload, signature] = (await signSession()).split(".");
  const forged = Buffer.from(JSON.stringify({ adminId: "someone" })).toString("base64url");
  const unsigned = Buffer.from(JSON.stringify({ alg: "none" })).toString("base64url");
  for (const bad of [undefined, "", "nonsense", `${header}.${forged}.${signature}`, `${unsigned}.${payload}.`]) {
    assert.equal(await verifySession(bad), null);
  }
});

test("repeated wrong passwords pause sign-in for 15 minutes", () => {
  const start = 1_000_000;
  for (let attempt = 0; attempt < 19; attempt += 1) recordFailedSignIn(start);
  assert.equal(isSignInBlocked(start), false);
  recordFailedSignIn(start);
  assert.equal(isSignInBlocked(start), true);
  assert.equal(isSignInBlocked(start + 15 * 60_000), false);
});
