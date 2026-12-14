import sharp = require("sharp");
import timers = require("node:timers/promises");
import compressionProcessor = require("../image-compression/image-compression.processor");
import compressionRules = require("../image-compression/image-compression.rules");
import compressorRepository = require("./compressor.repository");
import compressorSettings = require("./compressor.settings");
import type { CompressorOutcome, RemoteCompressorSettings } from "./compressor.types";

// A busy compressor frees a slot within seconds, so a few short waits usually avoid failing the request.
const maxBusyAttempts = 3;

// Checks the file's real contents, because the type declared by an upload cannot be trusted.
async function isCompressibleImage(original: Buffer) {
  const { format } = await sharp(original).metadata();
  return compressionRules.compressibleMimeTypes.includes(`image/${format}`);
}

// Compresses in this process with sharp: the behaviour from before the home compressor existed.
async function compressInProcess(original: Buffer): Promise<CompressorOutcome> {
  try {
    if (!(await isCompressibleImage(original))) {
      return { status: "rejected", message: "Only JPEG, PNG, WebP and TIFF can be compressed." };
    }

    const compressed = await compressionProcessor.compressToJpeg(original);
    if (compressed.length >= original.length) {
      return { status: "rejected", message: "A compressed copy would not be smaller." };
    }
    return { status: "compressed", bytes: compressed };
  } catch (error) {
    console.error("Local compression failed:", error instanceof Error ? error.message : "Unknown error");
    return { status: "rejected", message: "This image could not be compressed." };
  }
}

// Sends the image to the home compressor, waiting and retrying briefly while all its slots are busy.
async function compressRemotely(settings: RemoteCompressorSettings, original: Buffer, contentType: string) {
  let outcome: CompressorOutcome = { status: "unavailable", reason: "busy" };
  for (let attempt = 1; attempt <= maxBusyAttempts; attempt += 1) {
    const result = await compressorRepository.requestCompression(settings, original, contentType);
    outcome = result.outcome;
    const isBusy = outcome.status === "unavailable" && outcome.reason === "busy";
    if (!isBusy || attempt === maxBusyAttempts) break;
    await timers.setTimeout(result.retryAfterMs);
  }
  return outcome;
}

// Compresses one image wherever COMPRESSOR_MODE says, so callers do not care which machine does the work.
async function compressImage(original: Buffer, contentType: string): Promise<CompressorOutcome> {
  const settings = compressorSettings.readCompressorSettings();
  if (settings.mode === "local") return compressInProcess(original);
  return compressRemotely(settings, original, contentType);
}

export = { compressImage };
