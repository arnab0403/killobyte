import type { DriveApiError } from "../drive-types";

// Why a picked file can or cannot join a compression job, as decided by the server.
export type PickedImageStatus =
  | "ready"
  | "already-optimized"
  | "compressed-copy"
  | "unsupported-type"
  | "too-large"
  | "not-accessible"
  | "folder";

// How many images inside a picked folder the server could see (trial test of folder picking).
export type FolderContents = {
  imageCount: number;
  hasMore: boolean;
};

export type PickedImage = {
  id: string;
  name: string;
  mimeType: string | null;
  size: string | null;
  thumbnailLink: string | null;
  status: PickedImageStatus;
  folderContents: FolderContents | null;
};

// A short-lived Google token for the Picker, plus the Drive permissions stored for the account.
export type PickerSession = {
  accessToken: string;
  expiresAt: number | null;
  grantedScopes: string[];
};

export type DrivePickerResult<Value> =
  | { status: "ready"; value: Value }
  | { status: "needs-connection" }
  | { status: "error"; message: string };

// The server checks at most this many picked files per request.
const idsPerRequest = 100;

// Turns a failed trial response into a reconnect prompt or a readable message.
async function readFailure(response: Response): Promise<DrivePickerResult<never>> {
  if (response.status === 401) return { status: "needs-connection" };
  if (response.status === 404) return { status: "error", message: "The Drive Picker trial is switched off on the server." };
  try {
    const { message } = (await response.json()) as DriveApiError;
    return { status: "error", message };
  } catch {
    return { status: "error", message: "The Drive request could not be completed." };
  }
}

// Asks the server for a fresh Picker token each time the Picker opens.
export async function requestPickerSession(): Promise<DrivePickerResult<PickerSession>> {
  const response = await fetch("/api/drive-picker/token", { cache: "no-store" });
  if (!response.ok) return readFailure(response);
  return { status: "ready", value: (await response.json()) as PickerSession };
}

// Has the server check every picked file, sending large selections in batches.
export async function requestPickedImageDetails(ids: string[]): Promise<DrivePickerResult<PickedImage[]>> {
  const images: PickedImage[] = [];
  for (let start = 0; start < ids.length; start += idsPerRequest) {
    const response = await fetch("/api/drive-picker/images", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: ids.slice(start, start + idsPerRequest) }),
    });
    if (!response.ok) return readFailure(response);
    const page = (await response.json()) as { images: PickedImage[] };
    images.push(...page.images);
  }
  return { status: "ready", value: images };
}

// Starts the Drive connection that asks only for per-file (drive.file) access.
export function connectGoogleDriveFileOnly() {
  const url = new URL("/api/auth/google/drive", window.location.origin);
  url.searchParams.set("access", "file");
  window.location.assign(url);
}
