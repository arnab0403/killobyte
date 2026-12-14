import os = require("node:os");
import process = require("node:process");
import type { CompressorConfig } from "./config.types";

// A short shared secret could be guessed, so startup refuses one.
const minimumSecretLength = 32;
const defaultPort = 6001;

// Reads a whole number above zero from the environment, or the default when it is unset.
function readPositiveInteger(name: string, defaultValue: number) {
  const rawValue = process.env[name]?.trim();
  if (!rawValue) return defaultValue;

  const value = Number(rawValue);
  if (!Number.isInteger(value) || value < 1) throw new Error(`${name} must be a whole number above zero.`);
  return value;
}

// Reads the settings once at startup, so a missing secret stops the service before it accepts work.
function readConfig(): CompressorConfig {
  const secret = process.env.COMPRESSOR_SECRET?.trim() ?? "";
  if (secret.length < minimumSecretLength) {
    throw new Error(`COMPRESSOR_SECRET must be at least ${minimumSecretLength} characters.`);
  }

  return {
    host: process.env.HOST?.trim() || "127.0.0.1",
    port: readPositiveInteger("PORT", defaultPort),
    secret,
    concurrency: readPositiveInteger("COMPRESSOR_CONCURRENCY", os.availableParallelism()),
  };
}

export = { readConfig };
