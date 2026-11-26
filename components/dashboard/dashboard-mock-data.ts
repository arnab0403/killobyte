// Placeholder Google Drive figures shown until real Drive data is connected.

export const driveAccount = {
  firstName: "Alex",
  email: "alex.dev@google.com",
  planLabel: "15 GB Plan",
};

export const storageQuotaGigabytes = 15;
export const freeSpaceGigabytes = 1.6;
export const usedGigabytes = 13.4;
export const usedPercent = 89.3;
export const recoverableGigabytes = 9.2;

export type StorageCategory = {
  id: string;
  label: string;
  detail: string;
  gigabytes: number;
  // CSS color used for the chart segment and legend swatch.
  color: string;
};

// Storage broken down by file type; the sizes add up to the full 15 GB quota.
export const storageCategories: StorageCategory[] = [
  {
    id: "photos",
    label: "High-Res Photos",
    detail: "JPEG & HEIC",
    gigabytes: 6.8,
    color: "var(--accent)",
  },
  {
    id: "screenshots",
    label: "PNG Shots",
    detail: "Retina caps",
    gigabytes: 3.2,
    color: "color-mix(in srgb, var(--accent) 42%, var(--primary))",
  },
  {
    id: "raw",
    label: "RAW / Scans",
    detail: "DNG & TIFF",
    gigabytes: 2.4,
    color: "#8196be",
  },
  {
    id: "documents",
    label: "Docs & Misc",
    detail: "PDFs & zips",
    gigabytes: 1.0,
    color: "#b5a6ca",
  },
  {
    id: "free",
    label: "Available Free Space",
    detail: "Unused quota",
    gigabytes: freeSpaceGigabytes,
    color: "var(--border)",
  },
];

// Converts a size in gigabytes into its share of the total quota, as a percentage string.
export function toQuotaPercent(gigabytes: number) {
  return ((gigabytes / storageQuotaGigabytes) * 100).toFixed(1);
}
