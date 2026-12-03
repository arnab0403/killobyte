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
  status: "running" | "completed" | "partial" | "failed";
  requested: number;
  succeeded: number;
  failed: number;
  startedAt: Date;
  finishedAt?: Date;
};
