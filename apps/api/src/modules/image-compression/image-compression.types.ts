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
