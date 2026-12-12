import driveRequest = require("../shared/drive-request");
import compressionProcessor = require("./image-compression.processor");
import compressionRepository = require("./image-compression.repository");
import compressionRules = require("./image-compression.rules");
import optimizationService = require("../optimization/optimization.service");
import sharedFoldersService = require("../shared-folders/shared-folders.service");
import type { JobSource } from "../optimization/optimization.types";
import type { CompressionJob, CompressionResult, OriginalReader, OutputFolder } from "./image-compression.types";

// Picks where a job's originals come from: the user's own grant, or the service account for shared folders.
// Compressed copies are always saved with the user's own grant.
function selectOriginalReader(refreshToken: string, source: JobSource): OriginalReader {
  if (source === "shared-folder") {
    return {
      fetchDetails: sharedFoldersService.fetchSharedOriginalDetails,
      download: sharedFoldersService.downloadSharedOriginal,
    };
  }
  return {
    fetchDetails: (fileId) => compressionRepository.fetchFileDetails(refreshToken, fileId),
    download: (fileId) => compressionRepository.downloadFile(refreshToken, fileId),
  };
}

// Compresses one image and saves the copy, reporting expected problems as a failed result.
async function compressImage(
  refreshToken: string,
  sourceFileId: string,
  readOutputFolder: () => Promise<OutputFolder>,
  beforeSave?: () => Promise<void>,
  source: JobSource = "drive",
): Promise<CompressionResult> {
  let name = sourceFileId;
  // Describes why this image was left without a compressed copy.
  const fail = (error: string): CompressionResult => ({ success: false, sourceFileId, name, error });
  const originals = selectOriginalReader(refreshToken, source);

  try {
    const file = await originals.fetchDetails(sourceFileId);
    name = file.name || sourceFileId;

    if (file.appProperties?.sourceFileId) return fail("This file is already a compressed copy.");
    if (!compressionRules.compressibleMimeTypes.includes(file.mimeType ?? "")) {
      return fail("Only JPEG, PNG, WebP and TIFF can be compressed.");
    }
    if (Number(file.size ?? 0) > compressionRules.maxOriginalBytes) return fail("This image is larger than 50 MB.");

    const original = await originals.download(sourceFileId);
    const compressed = await compressionProcessor.compressToJpeg(original);
    if (compressed.length >= original.length) return fail("A compressed copy would not be smaller.");

    const folder = await readOutputFolder();
    await beforeSave?.();
    const saved = await compressionRepository.saveCompressedImage(refreshToken, {
      folderId: folder.id,
      sourceFileId,
      // Swaps the old extension, because the copy is always a JPEG.
      fileName: `${name.replace(/\.[^.]+$/, "")}-optimised.jpg`,
      bytes: compressed,
    });
    if (!saved.id) throw new Error("Google Drive did not return the uploaded file.");

    return {
      success: true,
      sourceFileId,
      outputFileId: saved.id,
      name: saved.name || name,
      webViewLink: saved.webViewLink ?? null,
      originalBytes: original.length,
      optimizedBytes: compressed.length,
      savingPercent: Number(((1 - compressed.length / original.length) * 100).toFixed(1)),
    };
  } catch (error) {
    // A rejected token affects every image, so the whole job stops.
    if (driveRequest.isDriveAuthorizationError(error)) throw error;

    console.error(`Compression failed for ${sourceFileId} (Google status ${driveRequest.readErrorStatus(error) ?? "none"}).`);
    return fail("This image could not be compressed.");
  }
}

// Compresses the chosen images one at a time and summarizes what happened to each.
async function compressImages(refreshToken: string, fileIds: string[], userId: string): Promise<CompressionJob> {
  const jobId = await optimizationService.startJob(userId, fileIds.length);
  let outputFolder: OutputFolder | undefined;
  // Creates the folder only once there is something to put in it.
  const readOutputFolder = async () =>
    (outputFolder ??= await compressionRepository.findOrCreateOutputFolder(refreshToken));

  const results: CompressionResult[] = [];
  let interrupted = true;
  try {
    for (const fileId of fileIds) {
      const result = await compressImage(refreshToken, fileId, readOutputFolder);
      await optimizationService.recordResult(userId, jobId, result);
      results.push(result);
    }
    interrupted = false;
  } finally {
    await optimizationService.finishJob(jobId, interrupted);
  }

  const succeeded = results.filter((result) => result.success).length;
  return {
    jobId,
    total: results.length,
    succeeded,
    failed: results.length - succeeded,
    ...(outputFolder ? { outputFolder } : {}),
    results,
  };
}

export = { compressImage, compressImages };
