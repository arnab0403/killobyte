// Simulated batch run: constants, sample queue rows, and the maths that turn elapsed time into live stats.

export const TOTAL_FILES = 48;
export const BATCH_NUMBER = 104;
export const ORIGINAL_BATCH_MEGABYTES = 412;
// Share of the original size that is left after compression (matches the Compressor estimate).
export const COMPRESSED_SHARE = 0.166;
export const THROUGHPUT_FILES_PER_SECOND = 2.42;
export const WORKER_THREADS = 8;
// How many files are being encoded at the same moment.
export const ACTIVE_FILE_WINDOW = 9;

export type FileStatus = "completed" | "active" | "queued";

export type SampleFile = {
  id: string;
  fileName: string;
  dimensions: string;
  originalMegabytes: number;
  compressedMegabytes: number;
  // Position of this file in the full 48-file queue (0 is processed first).
  queueIndex: number;
  executionSeconds: number;
  workerNumber: number;
  thumbnailUrl?: string;
  // Icon shown instead of a thumbnail when no preview exists.
  placeholderIcon?: "image" | "document";
};

const THUMBNAIL_BASE_URL = "https://lh3.googleusercontent.com/aida-public/";

export const sampleFiles: SampleFile[] = [
  {
    id: "maui-beach",
    fileName: "DSC_8921_Maui_Beach.jpg",
    dimensions: "4032 × 3024",
    originalMegabytes: 14.8,
    compressedMegabytes: 1.9,
    queueIndex: 2,
    executionSeconds: 0.38,
    workerNumber: 3,
    thumbnailUrl:
      THUMBNAIL_BASE_URL +
      "AB6AXuC1BWFbRM1Tt0qNQKs50uhGQAbXS3wJ7NcHXBv0pTxdSNZg3wf7sac4MYE6wuEKv6Ikl8DP8Hid9wRhu8R293LYd9HJ_RjyVpW-M9ezduZSwDFr4Q7RWRFbq2hu2ltkQPOO3JB88tbES-BsMmYlgZWdDsB7jSXFZqtDQid4GWlB9x8HcC9nLsFaQZvRavLRwEqX2s1p-XpcHpt9nWIy7wBP76njXWQ8NKQimF0d7uY",
  },
  {
    id: "brand-portraits",
    fileName: "Brand_Portraits_Raw_02.png",
    dimensions: "6000 × 4000",
    originalMegabytes: 24.2,
    compressedMegabytes: 3.1,
    queueIndex: 9,
    executionSeconds: 0.52,
    workerNumber: 2,
    thumbnailUrl:
      THUMBNAIL_BASE_URL +
      "AB6AXuAJ17LJk_Hf_2YpQcNKLMXD38ztDBUr5Ez-SCe__41MqOpSogPZlpMWKxqSDFr161Y05a5IGmBoZTDF_zfeYsPkb6lb_YSoME_sT9Y0FLZNbsiz3kFTgOnLnKaPN9e1QaXiWVR7sQ8Ys0PPLeHnfIh0BhtITndhgPaTXqbcP9mlPAqzu60zQVXGrvM-iIiH8fEkWop9dtFNsHMUzmxqGBSArNlwpk7jFu2b2e8HOXE",
  },
  {
    id: "product-shoot",
    fileName: "Product_Shoot_HQ_v1.jpg",
    dimensions: "4400 × 3300",
    originalMegabytes: 9.8,
    compressedMegabytes: 1.3,
    queueIndex: 17,
    executionSeconds: 0.31,
    workerNumber: 4,
    thumbnailUrl:
      THUMBNAIL_BASE_URL +
      "AB6AXuDV6JCdeHOOfeb0v-YXhg0vSbzSAyMmWKL3ElKAEBIZ3-o6xTg61wA_7ckGn31GrI7ox3ZaTb2eC5kDf3fGQlAD5AKBlJgJq7jSVX9bI0ZuGj8PjWp6M9o6-5alT8voHk4vjg84t7EurVDPJBzcay-x2CzJbjLKuu54dx1uN8NQv7btxJV2VDQ_wd633QtgvbOC9B6xlabgqTrq_ui6YbLrC1204PP_eNTk890f0Gs",
  },
  {
    id: "alps-expedition",
    fileName: "Alps_Expedition_09.jpg",
    dimensions: "5120 × 2880",
    originalMegabytes: 12.1,
    compressedMegabytes: 1.6,
    queueIndex: 26,
    executionSeconds: 0.44,
    workerNumber: 1,
    thumbnailUrl:
      THUMBNAIL_BASE_URL +
      "AB6AXuABJhpPtMkTZBCwKX2_ZKfz_K7AUSRVKvws-uorrfk4ujElXVAl-HQsKzJbhddhGLzMOx7xU8Aj1opRq__xnq4uszfm-mOEzNQHX4phsY9DHzk0m_7nIjWZitg4nuW2AxmrsP4nUnz_JfUYYrEgMijQTpzkNw3q_fxlBgVeDPNe1S56Fg53tefgXfyvIQSbgNVFdUC6Vv8IdXk5xLf2XX3EucZlXrTnQxqrVRsnHy4",
  },
  {
    id: "architecture-interior",
    fileName: "Architecture_Interior_11.jpg",
    dimensions: "5472 × 3648",
    originalMegabytes: 18.4,
    compressedMegabytes: 2.4,
    queueIndex: 37,
    executionSeconds: 0.47,
    workerNumber: 5,
    placeholderIcon: "image",
  },
  {
    id: "schematic-scan",
    fileName: "Schematic_Archive_Scan.png",
    dimensions: "7200 × 4800",
    originalMegabytes: 31.6,
    compressedMegabytes: 4,
    queueIndex: 45,
    executionSeconds: 0.61,
    workerNumber: 6,
    placeholderIcon: "document",
  },
];

// Everything the progress page shows, calculated from how long the batch has been running.
export function getBatchSnapshot(elapsedMs: number) {
  const finishedFiles = Math.min(
    TOTAL_FILES,
    (elapsedMs / 1000) * THROUGHPUT_FILES_PER_SECOND,
  );
  const doneCount = Math.floor(finishedFiles);
  const activeCount = Math.min(ACTIVE_FILE_WINDOW, TOTAL_FILES - doneCount);
  const progressFraction = finishedFiles / TOTAL_FILES;
  const originalSoFarMegabytes = ORIGINAL_BATCH_MEGABYTES * progressFraction;
  const compressedSoFarMegabytes = originalSoFarMegabytes * COMPRESSED_SHARE;

  return {
    finishedFiles,
    doneCount,
    activeCount,
    queuedCount: TOTAL_FILES - doneCount - activeCount,
    progressPercent: progressFraction * 100,
    isComplete: finishedFiles >= TOTAL_FILES,
    remainingSeconds: (TOTAL_FILES - finishedFiles) / THROUGHPUT_FILES_PER_SECOND,
    originalSoFarMegabytes,
    compressedSoFarMegabytes,
    savedMegabytes: originalSoFarMegabytes - compressedSoFarMegabytes,
    savedPercent: (1 - COMPRESSED_SHARE) * 100,
  };
}

export type BatchSnapshot = ReturnType<typeof getBatchSnapshot>;

// Works out whether a sample file is queued, being encoded, or finished, and how far along it is.
export function getFileState(file: SampleFile, finishedFiles: number) {
  if (finishedFiles >= file.queueIndex + 1) {
    return { status: "completed" as FileStatus, progressFraction: 1 };
  }

  const progressFraction = Math.max(
    0,
    Math.min(
      1,
      (finishedFiles - (file.queueIndex + 1 - ACTIVE_FILE_WINDOW)) /
        ACTIVE_FILE_WINDOW,
    ),
  );

  return {
    status: (progressFraction > 0 ? "active" : "queued") as FileStatus,
    progressFraction,
  };
}

// Names the encoding stage that matches how far along a file is.
export function getStageLabel(progressFraction: number) {
  const percent = Math.round(progressFraction * 100);
  if (progressFraction < 0.25) return "Decoding source...";
  if (progressFraction < 0.55) return "Encoding WebP pass...";
  if (progressFraction < 0.85) return `Quantization (${percent}%)...`;
  return "Verifying SSIM...";
}

// Formats seconds as mm:ss.cc, e.g. "00:18.42".
export function formatClock(totalSeconds: number) {
  const safeSeconds = Math.max(0, totalSeconds);
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = Math.floor(safeSeconds % 60);
  const hundredths = Math.floor((safeSeconds % 1) * 100);
  const pad = (value: number) => String(value).padStart(2, "0");

  return `${pad(minutes)}:${pad(seconds)}.${pad(hundredths)}`;
}
