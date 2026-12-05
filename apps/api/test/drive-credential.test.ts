import assert = require("node:assert/strict");
import crypto = require("node:crypto");
import test = require("node:test");

process.env.DRIVE_TOKEN_KEY = crypto.randomBytes(32).toString("base64");

import encryption = require("../src/modules/drive-credential/drive-credential.encryption");
import driveRequest = require("../src/modules/shared/drive-request");

// Confirms credentials can be read and that repeated writes use different nonces.
function verifyCredentialRoundTrip() {
  const refreshToken = "1//abc";
  const encrypted = encryption.encryptToken(refreshToken);
  assert.equal(encryption.decryptToken(encrypted), refreshToken);
  assert.notEqual(encryption.encryptToken(refreshToken), encrypted);
}

// Checks that modified ciphertext and unsupported formats cannot be read.
function verifyCredentialAuthentication() {
  const [version, iv, tag, ciphertext] = encryption.encryptToken("1//abc").split(".") as [string, string, string, string];
  const tampered = `${ciphertext[0] === "A" ? "B" : "A"}${ciphertext.slice(1)}`;
  assert.throws(
    // Tampering must fail authentication even though the record still parses.
    () => encryption.decryptToken(`${version}.${iv}.${tag}.${tampered}`),
  );
  assert.throws(
    // A missing version must never be accepted as the current format.
    () => encryption.decryptToken(`${iv}.${tag}.${ciphertext}`),
  );
}

// Checks that the API cannot start with a missing key or the wrong key length.
function verifyKeyValidation() {
  const validKey = process.env.DRIVE_TOKEN_KEY!;
  try {
    process.env.DRIVE_TOKEN_KEY = crypto.randomBytes(16).toString("base64");
    assert.throws(encryption.assertEncryptionKeyConfigured, /DRIVE_TOKEN_KEY must be 32 random bytes/);
    delete process.env.DRIVE_TOKEN_KEY;
    assert.throws(encryption.assertEncryptionKeyConfigured, /DRIVE_TOKEN_KEY must be 32 random bytes/);
  } finally {
    process.env.DRIVE_TOKEN_KEY = validKey;
  }
  assert.doesNotThrow(encryption.assertEncryptionKeyConfigured);
}

// Verifies that only rejected Google grants require the account to reconnect.
function verifyAuthorizationErrors() {
  const rejectedGrant = Object.assign(new Error("OAuth error"), { response: { data: { error: "invalid_grant" } } });
  assert.equal(driveRequest.isDriveAuthorizationError({ status: 401 }), true);
  assert.equal(driveRequest.isDriveAuthorizationError({ response: { status: 401 } }), true);
  assert.equal(driveRequest.isDriveAuthorizationError(rejectedGrant), true);
  assert.equal(driveRequest.isDriveAuthorizationError(new Error("invalid_grant")), true);
  assert.equal(driveRequest.isDriveAuthorizationError({ status: 403 }), false);
  assert.equal(driveRequest.isDriveAuthorizationError(new Error("boom")), false);
}

test("refresh tokens encrypt and decrypt with a fresh nonce per write", verifyCredentialRoundTrip);
test("tampered and unversioned tokens are rejected", verifyCredentialAuthentication);
test("missing and incorrectly sized keys are rejected", verifyKeyValidation);
test("Drive grant failures are distinct from unrelated request errors", verifyAuthorizationErrors);
