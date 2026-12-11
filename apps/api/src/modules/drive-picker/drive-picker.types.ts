// Why a picked file can or cannot join a compression job.
export type PickedImageStatus =
  | "ready"
  | "already-optimized"
  | "compressed-copy"
  | "unsupported-type"
  | "too-large"
  | "not-accessible"
  | "folder";

// How many images Killobyte can see inside a picked folder (trial test of whether folder picks share contents).
export type FolderContents = {
  imageCount: number;
  hasMore: boolean;
};

// What the review screen shows for one file the user picked in the Google Picker.
export type PickedImage = {
  id: string;
  name: string;
  mimeType: string | null;
  size: string | null;
  thumbnailLink: string | null;
  status: PickedImageStatus;
  folderContents: FolderContents | null;
};

// The Drive fields read for each picked file.
export type PickedFileDetails = {
  id?: string | null;
  name?: string | null;
  mimeType?: string | null;
  size?: string | null;
  thumbnailLink?: string | null;
  appProperties?: Record<string, string> | null;
};
