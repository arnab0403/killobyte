// Types, options, and helpers for showing Google Drive images in the gallery.
import type { DriveImage } from "@/lib/drive-types";

export type ImageFormat = "jpeg" | "png" | "webp" | "other";
export type ImageStatus = "compressed" | "duplicate";

export type GalleryImage = {
  id: string;
  fileName: string;
  sizeMegabytes: number;
  format: ImageFormat;
  isScreenshot: boolean;
  status?: ImageStatus;
  thumbnailUrl: string | null;
};

export type FilterId = "all" | ImageFormat | "screenshots";
export type SortOrder = "largest" | "smallest" | "name";

export const LARGE_IMAGE_THRESHOLD_MEGABYTES = 10;
export const MIN_THUMBNAIL_SIZE_PIXELS = 160;
export const MAX_THUMBNAIL_SIZE_PIXELS = 320;
export const DEFAULT_THUMBNAIL_SIZE_PIXELS = 200;
// Share of an image's size that compression is expected to remove.
export const EXPECTED_SAVINGS_RATIO = 0.84;

export const FILTER_OPTIONS: { id: FilterId; label: string }[] = [
  { id: "all", label: "All" },
  { id: "jpeg", label: "JPEG" },
  { id: "png", label: "PNG" },
  { id: "webp", label: "WebP" },
  { id: "screenshots", label: "Screenshots" },
];

export const SORT_OPTIONS: { id: SortOrder; label: string }[] = [
  { id: "largest", label: "Largest first" },
  { id: "smallest", label: "Smallest first" },
  { id: "name", label: "Name A–Z" },
];

const BYTES_PER_MEGABYTE = 1024 * 1024;
const FORMATS_BY_MIME_TYPE: Record<string, ImageFormat> = {
  "image/jpeg": "jpeg",
  "image/png": "png",
  "image/webp": "webp",
};

// Converts an image from the API into the shape the gallery displays.
export function toGalleryImage({ id, name, mimeType, size, thumbnailLink }: DriveImage): GalleryImage {
  return {
    id,
    fileName: name,
    sizeMegabytes: Number(size ?? 0) / BYTES_PER_MEGABYTE,
    format: FORMATS_BY_MIME_TYPE[mimeType] ?? "other",
    // Drive does not label screenshots, so the file name is the only hint.
    isScreenshot: /screen[ _-]?shot/i.test(name),
    thumbnailUrl: thumbnailLink,
  };
}

// Formats a size in megabytes for display, e.g. "18.4 MB".
export function formatMegabytes(megabytes: number) {
  return `${megabytes.toFixed(1)} MB`;
}

// Formats a byte count, using kilobytes for files under a megabyte.
export function formatFileSize(bytes: number) {
  if (bytes < BYTES_PER_MEGABYTE) return `${Math.round(bytes / 1024)} KB`;
  return formatMegabytes(bytes / BYTES_PER_MEGABYTE);
}

// Keeps only the images that match the active filter chip and the search text.
export function filterImages(
  images: GalleryImage[],
  filterId: FilterId,
  searchQuery: string,
) {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return images.filter((image) => {
    const matchesFilter =
      filterId === "all" ||
      (filterId === "screenshots" ? image.isScreenshot : image.format === filterId);
    const matchesSearch = image.fileName.toLowerCase().includes(normalizedQuery);
    return matchesFilter && matchesSearch;
  });
}

// Returns a new list ordered by size or name.
export function sortImages(images: GalleryImage[], sortOrder: SortOrder) {
  const sortedImages = [...images];

  if (sortOrder === "largest") {
    sortedImages.sort((a, b) => b.sizeMegabytes - a.sizeMegabytes);
  } else if (sortOrder === "smallest") {
    sortedImages.sort((a, b) => a.sizeMegabytes - b.sizeMegabytes);
  } else {
    sortedImages.sort((a, b) => a.fileName.localeCompare(b.fileName));
  }

  return sortedImages;
}

// Tells whether an image is big enough to be worth compressing.
export function isLargeImage(image: GalleryImage) {
  return image.sizeMegabytes > LARGE_IMAGE_THRESHOLD_MEGABYTES;
}
