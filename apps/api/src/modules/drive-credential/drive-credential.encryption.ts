import crypto = require("node:crypto");
import process = require("node:process");

// Validates the dedicated credential key before AES-256-GCM uses it.
function readEncryptionKey() {
  const key = Buffer.from(process.env.DRIVE_TOKEN_KEY ?? "", "base64");
  if (key.length !== 32) {
    throw new Error("DRIVE_TOKEN_KEY must be 32 random bytes encoded as base64.");
  }
  return key;
}

// Encrypts each token with a unique nonce and authenticates the stored ciphertext.
function encryptToken(plainText: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", readEncryptionKey(), iv);
  const cipherText = Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]);
  return `v1.${iv.toString("base64url")}.${cipher.getAuthTag().toString("base64url")}.${cipherText.toString("base64url")}`;
}

// Rejects malformed records or ciphertext that fails authentication.
function decryptToken(encrypted: string): string {
  const parts = encrypted.split(".");
  const [version, encodedIv, encodedTag, encodedCipherText] = parts;
  if (parts.length !== 4 || version !== "v1" || !encodedIv || !encodedTag || encodedCipherText === undefined) {
    throw new Error("Invalid encrypted Drive credential.");
  }

  const iv = Buffer.from(encodedIv, "base64url");
  if (iv.length !== 12) throw new Error("Invalid encrypted Drive credential.");

  const decipher = crypto.createDecipheriv("aes-256-gcm", readEncryptionKey(), iv, { authTagLength: 16 });
  decipher.setAuthTag(Buffer.from(encodedTag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(encodedCipherText, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

// Fails startup early when the server cannot encrypt or read Drive credentials.
function assertEncryptionKeyConfigured() {
  readEncryptionKey();
}

export = { encryptToken, decryptToken, assertEncryptionKeyConfigured };
