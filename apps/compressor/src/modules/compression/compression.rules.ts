// Must match the API's image-compression rules, so the API never sends an image the compressor refuses.
const compressibleMimeTypes = ["image/jpeg", "image/png", "image/webp", "image/tiff"];
// Protects memory, since each original is held in memory while it is compressed.
const maxOriginalBytes = 50 * 1024 * 1024;
// Stops tiny files that decode to huge images (decompression bombs). This is sharp's own default limit.
const maxInputPixels = 268_402_689;
const jpegQuality = 80;

export = { compressibleMimeTypes, maxOriginalBytes, maxInputPixels, jpegQuality };
