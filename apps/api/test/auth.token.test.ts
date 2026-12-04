import assert = require("node:assert/strict");
import test = require("node:test");
import authToken = require("../src/modules/auth/auth.token");

// Checks that a JWT carries only account and session IDs and rejects tampering and expiry.
function verifyTokenSecurity() {
  process.env.SESSION_SECRET ||= "test-only-session-secret-with-enough-entropy";
  const token = authToken.issueUserToken("google-account", "stored-session");
  assert.deepEqual(authToken.verifyUserToken(token), {
    userId: "google-account",
    sessionId: "stored-session",
  });

  const [header, payload, signature] = token.split(".") as [string, string, string];
  const decodedPayload = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Record<string, unknown>;
  assert.equal(decodedPayload.name, undefined);
  assert.equal(decodedPayload.email, undefined);
  assert.equal(decodedPayload.avatarUrl, undefined);

  const changedSignature = `${signature[0] === "A" ? "B" : "A"}${signature.slice(1)}`;
  assert.equal(authToken.verifyUserToken(`${header}.${payload}.${changedSignature}`), null);

  const originalNow = Date.now;
  try {
    Date.now = () => originalNow() + (authToken.tokenLifetimeSeconds + 1) * 1000;
    assert.equal(authToken.verifyUserToken(token), null);
  } finally {
    Date.now = originalNow;
  }
}

test("account JWTs contain no profile data and expire safely", verifyTokenSecurity);
