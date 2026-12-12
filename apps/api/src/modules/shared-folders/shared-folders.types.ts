import type { drive_v3 } from "googleapis";

// What Drive reports about an item the service account can see, including who owns and who shared it.
export type SharedDriveItem = Pick<drive_v3.Schema$File, "id" | "name" | "mimeType" | "size" | "owners" | "sharingUser">;

// The top-level item a user shared; every image found inside it belongs to the user who shared it.
export type SharedRoot = {
  id: string;
  name: string;
};

// One image a user shared with Killobyte, saved so later requests can check ownership without asking Drive.
export type SharedImageRecord = {
  userId: string;
  fileId: string;
  name: string;
  mimeType: string;
  size: number | null;
  rootId: string;
  rootName: string;
  discoveryId: string;
  discoveredAt: Date;
};

// Whether a shared image can join a compression job, using the worker's own limits.
export type SharedImageStatus = "ready" | "already-optimized" | "too-large";

// One shared image as the page shows it.
export type SharedImage = {
  id: string;
  name: string;
  mimeType: string;
  size: number | null;
  folderName: string;
  status: SharedImageStatus;
};

// One page of the user's shared images.
export type SharedImagePage = {
  images: SharedImage[];
  page: number;
  pageCount: number;
  totalCount: number;
};

// Every ready image for "Select all" (capped at one job), plus how many are ready in total.
export type ReadySharedImages = {
  images: Array<{ id: string; name: string }>;
  readyCount: number;
};

// What the page needs before listing: where to share, how many images are known, and whether copies can be saved.
export type SharedFolderStatus = {
  serviceAccountEmail: string;
  imageCount: number;
  lastDiscoveredAt: Date | null;
  canSaveCopies: boolean;
};

// What one discovery run found, for the page and the diagnostic script.
export type DiscoverySummary = {
  sharedItemCount: number;
  folderCount: number;
  imageCount: number;
  skippedCount: number;
  truncated: boolean;
};
