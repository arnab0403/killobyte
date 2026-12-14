import compressorService = require("../compressor/compressor.service");

// Compresses an uploaded image with the same settings used for Drive images, on whichever compressor is configured.
function compressUpload(original: Buffer, contentType: string) {
  return compressorService.compressImage(original, contentType);
}

export = { compressUpload };
