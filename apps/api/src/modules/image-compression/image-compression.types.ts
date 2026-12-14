// What the compressor needs to know about an original before downloading it.
export type OriginalDetails = {
  name?: string | null;
  mimeType?: string | null;
  size?: string | null;
  appProperties?: Record<string, string> | null;
};

// Reads originals for one job, either with the user's own grant or through the service account.
export type OriginalReader = {
  fetchDetails: (fileId: string) => Promise<OriginalDetails>;
  download: (fileId: string) => Promise<Buffer>;
};

// The Drive folder that receives the compressed copies.
export type OutputFolder = {
  id: string;
  name: string;
};

// Details of a compressed copy that was saved to Drive.
export type CompressionSuccess = {
  success: true;
  sourceFileId: string;
  outputFileId: string;
  name: string;
  webViewLink: string | null;
  originalBytes: number;
  optimizedBytes: number;
  savingPercent: number;
};

// Why one image did not get a compressed copy.
export type CompressionFailure = {
  success: false;
  sourceFileId: string;
  name: string;
  error: string;
};

export type CompressionResult = CompressionSuccess | CompressionFailure;

// Summary returned after every requested image has been handled.
export type CompressionJob = {
  jobId: string;
  total: number;
  succeeded: number;
  failed: number;
  outputFolder?: OutputFolder;
  results: CompressionResult[];
};
