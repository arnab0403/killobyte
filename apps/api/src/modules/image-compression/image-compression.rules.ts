// Limits shared by Drive and local compression, so both accept the same images.
const compressibleMimeTypes = ["image/jpeg", "image/png", "image/webp", "image/tiff"];
// Protects the server's memory, since each original is held there while it is compressed.
const maxOriginalBytes = 50 * 1024 * 1024;

export = { compressibleMimeTypes, maxOriginalBytes };
