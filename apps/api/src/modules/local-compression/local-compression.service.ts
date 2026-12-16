import compressorService = require("../compressor/compressor.service");
import uploadUsageRepository = require("./local-compression.repository");

// Compresses an uploaded image with the same settings used for Drive images, on whichever compressor is configured.
function compressUpload(original: Buffer, contentType: string) {
  return compressorService.compressImage(original, contentType);
}

// Records how much an upload shrank, under the account when there is one and the IP address otherwise.
// A reporting failure is only logged, because the visitor's compressed image is already finished.
async function recordCompressedUpload(userId: string | undefined, ip: string, originalBytes: number, optimizedBytes: number) {
  const owner = userId ? { userId, ip: null } : { userId: null, ip };
  try {
    await uploadUsageRepository.addCompressedUpload(owner, originalBytes, optimizedBytes);
  } catch (error) {
    console.error("Could not record upload usage:", error instanceof Error ? error.message : "Unknown error");
  }
}

export = { compressUpload, recordCompressedUpload };
