import type { DriveApiError } from "../drive-types";

// Whether a shared image can join a compression job, as decided by the server.
export type SharedImageStatus = "ready" | "already-optimized" | "too-large";

export type SharedImage = {
  id: string;
  name: string;
  mimeType: string;
  size: number | null;
  folderName: string;
  status: SharedImageStatus;
};

export type SharedImagePage = {
  images: SharedImage[];
  page: number;
  pageCount: number;
  totalCount: number;
};

// Where to share, how many images are known, and whether the user's grant can save compressed copies.
export type SharedFolderStatus = {
  serviceAccountEmail: string;
  imageCount: number;
  lastDiscoveredAt: string | null;
  canSaveCopies: boolean;
};

// What one Refresh found.
export type DiscoverySummary = {
  sharedItemCount: number;
  folderCount: number;
  imageCount: number;
  skippedCount: number;
  truncated: boolean;
};

export type ReadySharedImages = {
  images: Array<{ id: string; name: string }>;
  readyCount: number;
};

export type SharedFolderResult<Value> =
  | { status: "ready"; value: Value }
  | { status: "signed-out" }
  | { status: "trial-off" }
  | { status: "busy"; message: string }
  | { status: "error"; message: string };

// Turns a failed shared-folder response into a state the page can show.
async function readFailure(response: Response): Promise<SharedFolderResult<never>> {
  if (response.status === 401) return { status: "signed-out" };
  if (response.status === 404) return { status: "trial-off" };
  let message = "Your shared folders could not be loaded. Try again.";
  try {
    message = ((await response.json()) as DriveApiError).message || message;
  } catch {
    // Keeps the generic message when the body is not JSON.
  }
  return response.status === 409 ? { status: "busy", message } : { status: "error", message };
}

// Reads a JSON response from a shared-folder endpoint.
async function readSharedFolderResponse<Value>(response: Response): Promise<SharedFolderResult<Value>> {
  if (!response.ok) return readFailure(response);
  return { status: "ready", value: (await response.json()) as Value };
}

// Loads where to share and whether compressed copies can be saved.
export async function requestSharedFolderStatus() {
  const response = await fetch("/api/shared-folders/status", { cache: "no-store" });
  return readSharedFolderResponse<SharedFolderStatus>(response);
}

// Loads one page of the images the user shared with Killobyte.
export async function requestSharedImagePage(page: number) {
  const response = await fetch(`/api/shared-folders/images?page=${page}`, { cache: "no-store" });
  return readSharedFolderResponse<SharedImagePage>(response);
}

// Loads every ready image (up to one job) for "Select all".
export async function requestReadySharedImages() {
  const response = await fetch("/api/shared-folders/ready-images", { cache: "no-store" });
  return readSharedFolderResponse<ReadySharedImages>(response);
}

// Asks the server to look again at what the user shared.
export async function requestSharedFolderRefresh() {
  const response = await fetch("/api/shared-folders/refresh", { method: "POST" });
  return readSharedFolderResponse<DiscoverySummary>(response);
}

// Builds the preview address for one shared image; the server refuses files outside the user's own shares.
export function sharedThumbnailUrl(imageId: string) {
  return `/api/shared-folders/thumbnails/${encodeURIComponent(imageId)}`;
}

// Connects Drive with per-file access, which is only used to save compressed copies, and returns to this page.
export function connectDriveForSharedFolders() {
  const url = new URL("/api/auth/google/drive", window.location.origin);
  url.searchParams.set("access", "file");
  window.location.assign(url);
}
