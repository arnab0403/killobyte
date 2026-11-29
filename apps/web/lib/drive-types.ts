export type DriveConnectionStatus = {
  connected: boolean;
};

export type DriveImage = {
  id: string;
  name: string;
  mimeType: string;
  size: string | null;
  thumbnailLink: string | null;
};

export type DriveImageListResponse = {
  images: DriveImage[];
  nextPageToken: string | null;
};

export type DriveImageSuccess = {
  sourceFileId: string;
  outputFileId: string;
  name: string;
  webViewLink: string | null;
  savingPercent: number;
  originalBytes: number;
  optimizedBytes: number;
  success: true;
};

export type DriveImageFailure = {
  sourceFileId: string;
  name: string;
  error: string;
  success: false;
};

export type DriveImageResult = DriveImageSuccess | DriveImageFailure;

export type DriveImageJobResponse = {
  total: number;
  succeeded: number;
  failed: number;
  outputFolder?: {
    id: string;
    name: string;
  };
  results: DriveImageResult[];
};

export type DriveApiError = {
  error: string;
  message: string;
  details?: unknown;
};
