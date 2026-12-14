import type { DriveApiError, DriveImageResult } from "../drive-types";

export type CompressionJobStatus = "queued" | "running" | "completed" | "partial" | "failed";
export type CompressionJobImage = { id: string; name: string };
export type CompressionJobError = { message: string; needsReconnect: boolean };
// Where a job's originals are read from: the user's Drive, or folders shared with Killobyte.
export type CompressionJobSource = "drive" | "shared-folder";

export type CompressionJobSummary = {
  _id: string;
  status: CompressionJobStatus;
  requested: number;
  succeeded: number;
  failed: number;
  results: DriveImageResult[];
  startedAt: string;
  finishedAt?: string;
};

export type CompressionJob = CompressionJobSummary & {
  images?: CompressionJobImage[];
  currentFileId?: string;
  error?: CompressionJobError;
  // Why a running job is paused, such as the compressor being offline; it resumes on its own.
  notice?: string;
};

const reconnectErrors = new Set(["DriveNotConnected", "DriveUploadNotAllowed"]);

// Links every entry point to the same refreshable job page.
export function compressionJobPath(jobId: string) {
  return `/compressor/running/${encodeURIComponent(jobId)}`;
}

// Identifies the states that are expected to change without user action.
export function isActiveCompressionJob(status: CompressionJobStatus) {
  return status === "queued" || status === "running";
}

// Submits a whole selection and returns its durable job ID; shared-folder selections say so with their source.
export async function startCompressionJob(
  images: CompressionJobImage[],
  source: CompressionJobSource = "drive",
): Promise<{ jobId: string } | { error: CompressionJobError }> {
  const response = await fetch("/api/drive/image-compression/jobs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(source === "drive" ? { images } : { images, source }),
  });

  if (response.ok) return (await response.json()) as { jobId: string };
  const { error, message } = (await response.json()) as DriveApiError;
  return { error: { message, needsReconnect: reconnectErrors.has(error) } };
}

// Reads a fresh snapshot of a single job through the authenticated web proxy.
export async function readCompressionJob(jobId: string, signal: AbortSignal): Promise<{ job: CompressionJob } | { message: string; retryable: boolean }> {
  const response = await fetch(`/api/jobs/${encodeURIComponent(jobId)}`, { cache: "no-store", signal });
  if (response.ok) return (await response.json()) as { job: CompressionJob };

  const { message } = (await response.json()) as DriveApiError;
  return { message, retryable: response.status >= 500 || response.status === 429 };
}
