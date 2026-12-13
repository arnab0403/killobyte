import process = require("node:process");
import type { CompressorSettings } from "./compressor.types";

const minimumSecretLength = 32;
const defaultTimeoutMs = 60_000;

// Reads COMPRESSOR_TIMEOUT_MS, or the default when it is unset.
function readTimeoutMs() {
  const rawValue = process.env.COMPRESSOR_TIMEOUT_MS?.trim();
  if (!rawValue) return defaultTimeoutMs;

  const timeoutMs = Number(rawValue);
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1000) {
    throw new Error("COMPRESSOR_TIMEOUT_MS must be a whole number of at least 1000.");
  }
  return timeoutMs;
}

// Reads the remote compressor's address, which must be a plain http(s) URL.
function readCompressorUrl() {
  const rawValue = process.env.COMPRESSOR_URL?.trim();
  if (!rawValue) throw new Error("COMPRESSOR_URL is required when COMPRESSOR_MODE=remote.");

  const url = URL.canParse(rawValue) ? new URL(rawValue) : null;
  if (!url || (url.protocol !== "http:" && url.protocol !== "https:")) {
    throw new Error("COMPRESSOR_URL must be an http:// or https:// address.");
  }
  return url;
}

// Decides where images are compressed. Unset means "local", so existing setups keep working unchanged.
function readCompressorSettings(): CompressorSettings {
  const mode = process.env.COMPRESSOR_MODE?.trim() || "local";
  if (mode === "local") return { mode };
  if (mode !== "remote") throw new Error('COMPRESSOR_MODE must be "local" or "remote".');

  const secret = process.env.COMPRESSOR_SECRET?.trim() ?? "";
  if (secret.length < minimumSecretLength) {
    throw new Error(`COMPRESSOR_SECRET must be at least ${minimumSecretLength} characters when COMPRESSOR_MODE=remote.`);
  }
  return { mode, url: readCompressorUrl(), secret, timeoutMs: readTimeoutMs() };
}

// Stops startup on a broken compressor setting, instead of failing on the first upload.
function assertCompressorConfigured() {
  const settings = readCompressorSettings();
  return settings.mode === "remote" ? `remote (${settings.url.origin})` : "local";
}

export = { readCompressorSettings, assertCompressorConfigured };
