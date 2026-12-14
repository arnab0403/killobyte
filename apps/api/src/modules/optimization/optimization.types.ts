import type { CompressionResult } from "../image-compression/image-compression.types";

// One successfully saved Drive copy, uniquely identified by its user and original image.
export type OptimizationResultRecord = {
  userId: string;
  sourceFileId: string;
  outputFileId: string;
  originalBytes: number;
  optimizedBytes: number;
  bytesSaved: number;
  lastJobId: string;
  createdAt: Date;
  updatedAt: Date;
};

// A user's requested batch and its progress through the backend.
export type OptimizationJobRecord = {
  _id: string;
  userId: string;
  status: "queued" | "running" | "completed" | "partial" | "failed";
  requested: number;
  succeeded: number;
  failed: number;
  results: CompressionResult[];
  startedAt: Date;
  updatedAt: Date;
  finishedAt?: Date;
  images?: JobImage[];
  currentFileId?: string;
  error?: JobError;
  // Why a running job is paused, such as the compressor being offline. Cleared when it moves again.
  notice?: string;
  active?: true;
  queue?: JobQueue;
  // Absent on ordinary jobs; "shared-folder" jobs read originals through Killobyte's service account.
  source?: JobSource;
};

export type JobImage = { id: string; name: string };
// Where a job's originals are read from: the user's own Drive grant, or folders shared with the service account.
export type JobSource = "drive" | "shared-folder";
export type JobError = { message: string; needsReconnect: boolean };

// Internal worker ownership and a reference to the encrypted Drive session.
export type JobQueue = { sessionId: string; leaseUntil: Date; leaseId?: string };
export type ClaimedJob = OptimizationJobRecord & {
  images: JobImage[];
  queue: JobQueue & { leaseId: string };
};
