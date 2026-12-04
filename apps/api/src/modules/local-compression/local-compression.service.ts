import sharp = require("sharp");
import compressionProcessor = require("../image-compression/image-compression.processor");
import compressionRules = require("../image-compression/image-compression.rules");

type LocalCompressionOutcome = { success: true; bytes: Buffer } | { success: false; error: string };

// Checks the file's real contents, because the type declared by an upload cannot be trusted.
async function isCompressibleImage(original: Buffer) {
  const { format } = await sharp(original).metadata();
  return compressionRules.compressibleMimeTypes.includes(`image/${format}`);
}

// Compresses an uploaded image in memory with the same settings used for Drive images.
async function compressUpload(original: Buffer): Promise<LocalCompressionOutcome> {
  // Describes why the upload was left without a compressed copy.
  const fail = (error: string): LocalCompressionOutcome => ({ success: false, error });

  try {
    if (!(await isCompressibleImage(original))) return fail("Only JPEG, PNG, WebP and TIFF can be compressed.");

    const compressed = await compressionProcessor.compressToJpeg(original);
    if (compressed.length >= original.length) return fail("A compressed copy would not be smaller.");

    return { success: true, bytes: compressed };
  } catch (error) {
    console.error("Local compression failed:", error instanceof Error ? error.message : "Unknown error");
    return fail("This image could not be compressed.");
  }
}

export = { compressUpload };
