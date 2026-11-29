// Placeholder results for the most recent compression job until real job history is connected.

export const completedJob = {
  batchNumber: 104,
  jobId: "opt_wasm_912803",
  elapsedSeconds: 4.82,
  fileCount: 48,
  originalMegabytes: 412,
  compressedMegabytes: 68.4,
  backupPath: "/_Killobyte_Backup/2025-05-18_batch104",
};

export type ProcessedFile = {
  fileName: string;
  folder: string;
  conversion: string;
  originalMegabytes: number;
  compressedMegabytes: number;
  // Structural similarity between the original and the compressed image (1.000 = identical).
  similarityScore: string;
};

export const processedFiles: ProcessedFile[] = [
  {
    fileName: "IMG_2024_StJohn_Beach.heic",
    folder: "Vacations/VirginIslands",
    conversion: "HEIC → WebP",
    originalMegabytes: 14.8,
    compressedMegabytes: 1.89,
    similarityScore: "0.998",
  },
  {
    fileName: "DSC08291_Wedding_Reception.arw",
    folder: "Events/2024",
    conversion: "RAW → MozJPEG",
    originalMegabytes: 28.4,
    compressedMegabytes: 3.41,
    similarityScore: "0.992",
  },
  {
    fileName: "App_Architecture_Diagram_v4.png",
    folder: "Work/Projects",
    conversion: "PNG → Oxipng",
    originalMegabytes: 9.2,
    compressedMegabytes: 1.44,
    similarityScore: "1.000",
  },
  {
    fileName: "Scan_Tax_Receipts_Q1_2025.jpg",
    folder: "Finance/Receipts",
    conversion: "JPEG → WebP",
    originalMegabytes: 11.6,
    compressedMegabytes: 1.82,
    similarityScore: "0.995",
  },
  {
    fileName: "4K_Wallpaper_Mountain_Dusk.png",
    folder: "Wallpapers",
    conversion: "PNG → AVIF",
    originalMegabytes: 19.5,
    compressedMegabytes: 2.11,
    similarityScore: "0.996",
  },
];

// Percentage of the original size that compression removed for one file.
export function getSavingsPercent(file: ProcessedFile) {
  return (1 - file.compressedMegabytes / file.originalMegabytes) * 100;
}

// Builds the audit report as CSV text, one row per processed file.
export function buildAuditCsv(files: ProcessedFile[]) {
  const header = [
    "File Name",
    "Folder",
    "Conversion",
    "Original (MB)",
    "Compressed (MB)",
    "Savings (%)",
    "SSIM",
  ];
  const rows = files.map((file) => [
    file.fileName,
    file.folder,
    file.conversion,
    file.originalMegabytes.toFixed(2),
    file.compressedMegabytes.toFixed(2),
    getSavingsPercent(file).toFixed(1),
    file.similarityScore,
  ]);

  return [header, ...rows]
    .map((row) => row.map((cell) => `"${cell}"`).join(","))
    .join("\n");
}
