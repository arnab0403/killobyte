import compressionProcessor = require("./compression.processor");
import compressionRules = require("./compression.rules");
import type { CompressionOutcome, CompressionRejection } from "./compression.types";

// Describes why an image was refused, in the shape the controller sends back.
function reject(error: CompressionRejection, message: string): CompressionOutcome {
  return { success: false, error, message };
}

// Checks that the bytes are a supported image of a safe size before any full decoding starts.
async function checkOriginal(original: Buffer): Promise<CompressionOutcome | null> {
  let info: Awaited<ReturnType<typeof compressionProcessor.readImageInfo>>;
  try {
    info = await compressionProcessor.readImageInfo(original);
  } catch {
    return reject("CorruptImage", "The image could not be read.");
  }

  if (!compressionRules.compressibleMimeTypes.includes(`image/${info.format}`)) {
    return reject("UnsupportedFormat", "Only JPEG, PNG, WebP and TIFF can be compressed.");
  }
  if (info.width * info.height > compressionRules.maxInputPixels) {
    return reject("ImageTooLarge", "This image has too many pixels to compress.");
  }
  return null;
}

// Compresses one image in memory and keeps the copy only when it is smaller than the original.
async function compressImage(original: Buffer): Promise<CompressionOutcome> {
  const refusal = await checkOriginal(original);
  if (refusal) return refusal;

  let compressed: Buffer;
  try {
    compressed = await compressionProcessor.compressToJpeg(original);
  } catch {
    return reject("CorruptImage", "The image could not be decoded.");
  }

  if (compressed.length >= original.length) {
    return reject("NotSmaller", "A compressed copy would not be smaller.");
  }
  return { success: true, bytes: compressed, originalBytes: original.length, outputBytes: compressed.length };
}

export = { compressImage };
