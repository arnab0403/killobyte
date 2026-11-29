import { useState } from "react";
import type { DriveApiError, DriveImageJobResponse, DriveImageResult } from "@/lib/drive-types";

// The most images the API accepts in one request.
const IMAGES_PER_REQUEST = 20;
// API error codes that are fixed by connecting Google Drive again.
const RECONNECT_ERRORS = new Set(["NotSignedIn", "DriveNotConnected", "DriveUploadNotAllowed"]);

export type CompressionError = {
  message: string;
  needsReconnect: boolean;
};

export type CompressionState =
  | { status: "idle" }
  | { status: "running"; completedCount: number; totalCount: number }
  | { status: "finished"; results: DriveImageResult[]; error: CompressionError | null };

type BatchOutcome = { results: DriveImageResult[] } | { error: CompressionError };

// Sends one batch of images to be compressed and describes what came back.
async function compressBatch(imageIds: string[]): Promise<BatchOutcome> {
  try {
    const response = await fetch("/api/drive/image-compression", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageIds }),
    });

    if (!response.ok) {
      const { error, message } = (await response.json()) as DriveApiError;
      return { error: { message, needsReconnect: RECONNECT_ERRORS.has(error) } };
    }

    const { results } = (await response.json()) as DriveImageJobResponse;
    return { results };
  } catch {
    // Covers network failures and responses that are not JSON.
    return { error: { message: "The compression request could not be completed.", needsReconnect: false } };
  }
}

// Runs compression for the selected images and tracks its progress and results.
export function useImageCompression() {
  const [compression, setCompression] = useState<CompressionState>({ status: "idle" });

  // Compresses the images batch by batch and returns the IDs the API handled.
  async function compressImages(imageIds: string[]) {
    const results: DriveImageResult[] = [];
    let error: CompressionError | null = null;

    for (let start = 0; start < imageIds.length && !error; start += IMAGES_PER_REQUEST) {
      setCompression({ status: "running", completedCount: results.length, totalCount: imageIds.length });
      const outcome = await compressBatch(imageIds.slice(start, start + IMAGES_PER_REQUEST));
      if ("error" in outcome) error = outcome.error;
      else results.push(...outcome.results);
    }

    setCompression({ status: "finished", results, error });
    return results.map((result) => result.sourceFileId);
  }

  // Hides the results of the last run.
  function dismissResults() {
    setCompression({ status: "idle" });
  }

  return { compression, compressImages, dismissResults };
}
