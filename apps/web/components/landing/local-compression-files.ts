// These limits mirror the API's rules, so unsuitable files are rejected before uploading.
const MAX_FILE_BYTES = 50 * 1024 * 1024;

const IMAGE_TYPES_BY_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  tif: "image/tiff",
  tiff: "image/tiff",
};

// File picker filter listing both extensions and types, since browsers differ in what they match.
export const ACCEPTED_FILE_TYPES = [
  ...Object.keys(IMAGE_TYPES_BY_EXTENSION).map((extension) => `.${extension}`),
  ...new Set(Object.values(IMAGE_TYPES_BY_EXTENSION)),
].join(",");

// Finds the image type, using the extension when the browser does not report one.
export function readImageType(file: File) {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const type = file.type || IMAGE_TYPES_BY_EXTENSION[extension];
  return Object.values(IMAGE_TYPES_BY_EXTENSION).includes(type) ? type : null;
}

// Explains why a file cannot be compressed, or returns null when it can.
export function readRejectionReason(file: File) {
  if (!readImageType(file)) return "Only JPEG, PNG, WebP and TIFF can be compressed.";
  if (file.size > MAX_FILE_BYTES) return "This image is larger than 50 MB.";
  return null;
}

// Names the download the same way as a Drive copy, which is always a JPEG.
export function buildOptimisedFileName(fileName: string) {
  return `${fileName.replace(/\.[^.]+$/, "")}-optimised.jpg`;
}
