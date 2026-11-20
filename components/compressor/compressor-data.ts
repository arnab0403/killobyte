// Options, placeholder batch details, and the savings estimate for the Compressor page.

export type PresetId = "balanced" | "max" | "lossless";
export type CodecId = "webp" | "original" | "avif";

export const PRESETS: {
  id: PresetId;
  label: string;
  caption: string;
  quality: number;
}[] = [
  { id: "balanced", label: "Balanced", caption: "Recommended", quality: 82 },
  { id: "max", label: "Max Save", caption: "Highest Ratio", quality: 68 },
  { id: "lossless", label: "Archive", caption: "True Lossless", quality: 100 },
];

export const CODECS: {
  id: CodecId;
  label: string;
  badge: string;
  description: string;
  // Name shown in the preview label, e.g. "WebP (82%)".
  previewName: string;
  // Output size relative to WebP at the same quality (lower is smaller).
  sizeFactor: number;
}[] = [
  {
    id: "webp",
    label: "Modern WebP",
    badge: "~30-50% smaller · Recommended",
    description:
      "Best all-rounder — cuts file size significantly while staying crisp and fully compatible with all web browsers and devices.",
    previewName: "WebP",
    sizeFactor: 1,
  },
  {
    id: "original",
    label: "Original Format",
    badge: "Preserves .jpg / .png",
    description:
      "Keeps existing format (.jpg / .png) — compresses the file without changing its file extension or type.",
    previewName: "JPEG",
    sizeFactor: 1.45,
  },
  {
    id: "avif",
    label: "Next-gen AVIF",
    badge: "Ultra-Compression",
    description:
      "Maximum space savings — state-of-the-art compression for the absolute smallest file sizes.",
    previewName: "AVIF",
    sizeFactor: 0.7,
  },
];

export const MIN_QUALITY = 40;
export const MAX_QUALITY = 100;
export const DEFAULT_PRESET_ID: PresetId = "balanced";
export const DEFAULT_CODEC_ID: CodecId = "webp";

export const batch = {
  number: 104,
  assetCount: 48,
  originalMegabytes: 412,
};

export const sampleImage = {
  fileName: "DSC_09842.raw.jpg",
  originalMegabytes: 14.8,
  dimensions: "4032 × 3024 px",
  url: "https://lh3.googleusercontent.com/aida-public/AB6AXuC-UYOMsPj1KXhKcJG4s0llT-0yWwNoyvMh7vY6sN3SrkeGO14sh_MphpuSh4hOtjkfMXnmJyOejE-auicjpQhJK5twWrwGiu-fXA2g7frtgf6So2hrtK4ckLkXCjJvzyNCfXqzxS583T88hWHHGg1oMDhbgdI5CkhxiP600KapvmPUdQKXeqLwmVUMJyJ8V15kN2HBwHE9Uo30ZmCjTwdkmCM0d7HRc_CAoIH5Meosdk-awJZmVgWg",
};

// Share of the original size left by WebP at the balanced quality (82).
const BALANCED_QUALITY = 82;
const BALANCED_WEBP_RETENTION = 0.166;
// How much faster size grows as quality rises above the balanced level.
const QUALITY_CURVE = 1.6;
// The sample photo compresses a little better than the batch average.
const SAMPLE_RETENTION_RATIO = 0.771;
const MAX_RETENTION = 0.95;

// Estimates the output size and savings for a codec and quality, for the whole batch and the sample.
export function estimateCompression(codecId: CodecId, quality: number) {
  const codec = CODECS.find((option) => option.id === codecId) ?? CODECS[0];
  const retention = Math.min(
    MAX_RETENTION,
    BALANCED_WEBP_RETENTION *
      codec.sizeFactor *
      Math.pow(quality / BALANCED_QUALITY, QUALITY_CURVE),
  );
  const forecastedMegabytes = batch.originalMegabytes * retention;
  const sampleRetention = retention * SAMPLE_RETENTION_RATIO;

  return {
    retentionPercent: retention * 100,
    reductionPercent: (1 - retention) * 100,
    forecastedMegabytes,
    reclaimedMegabytes: batch.originalMegabytes - forecastedMegabytes,
    sampleOptimizedMegabytes: sampleImage.originalMegabytes * sampleRetention,
    sampleReductionPercent: (1 - sampleRetention) * 100,
    fidelityPercent: 100 - (100 - quality) * 0.033,
    previewName: codec.previewName,
  };
}
