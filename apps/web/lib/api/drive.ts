import type { DriveApiError, DriveImageListResponse } from "../drive-types";

type DriveImagePageResult =
  | { status: "ready"; page: DriveImageListResponse }
  | { status: "needs-connection" }
  | { status: "error"; message: string };

// Follows empty Drive pages until there are images to show or the list ends.
export async function requestDriveImages(pageToken: string | null, signal: AbortSignal): Promise<DriveImagePageResult> {
  const requestedTokens = new Set<string | null>();
  let nextToken = pageToken;

  while (!requestedTokens.has(nextToken)) {
    requestedTokens.add(nextToken);
    const query = nextToken ? `?${new URLSearchParams({ pageToken: nextToken })}` : "";
    const response = await fetch(`/api/drive/images${query}`, { cache: "no-store", signal });

    if (response.status === 401) return { status: "needs-connection" };
    if (!response.ok) {
      const { message } = (await response.json()) as DriveApiError;
      return { status: "error", message };
    }

    const page = (await response.json()) as DriveImageListResponse;
    if (page.images.length > 0 || page.nextPageToken === null) return { status: "ready", page };
    nextToken = page.nextPageToken;
  }

  throw new Error("Drive repeated a page token without returning any images.");
}

// Sends only user-selected Drive image IDs to the compression endpoint.
export function requestDriveCompression(imageIds: string[]) {
  return fetch("/api/drive/image-compression", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ imageIds }),
  });
}
