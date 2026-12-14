import type { DriveApiError, DriveImage, DriveImageListResponse } from "../drive-types";

type DriveImagePageResult =
  | { status: "ready"; page: DriveImageListResponse }
  | { status: "needs-connection" }
  | { status: "error"; message: string };

// How many images one gallery page should hold, matching the API's largest batch.
const IMAGES_PER_PAGE = 50;

// Asks the API for up to `limit` images, starting where the given cursor left off.
async function requestDriveImageBatch(pageToken: string | null, limit: number, signal: AbortSignal): Promise<DriveImagePageResult> {
  const query = new URLSearchParams({ limit: String(limit) });
  if (pageToken) query.set("pageToken", pageToken);
  const response = await fetch(`/api/drive/images?${query}`, { cache: "no-store", signal });

  if (response.status === 401) return { status: "needs-connection" };
  if (!response.ok) {
    const { message } = (await response.json()) as DriveApiError;
    return { status: "error", message };
  }
  return { status: "ready", page: (await response.json()) as DriveImageListResponse };
}

// Builds one gallery page of 50 images. The API can return fewer when many images are already optimized,
// so this keeps asking for exactly the number still missing until the page is full or Drive has no more.
export async function requestDriveImages(pageToken: string | null, signal: AbortSignal): Promise<DriveImagePageResult> {
  const images: DriveImage[] = [];
  const requestedTokens = new Set<string | null>();
  let nextToken = pageToken;

  while (images.length < IMAGES_PER_PAGE) {
    if (requestedTokens.has(nextToken)) throw new Error("Drive repeated a page token while filling the gallery page.");
    requestedTokens.add(nextToken);

    const result = await requestDriveImageBatch(nextToken, IMAGES_PER_PAGE - images.length, signal);
    if (result.status !== "ready") return result;

    images.push(...result.page.images);
    nextToken = result.page.nextPageToken;
    if (nextToken === null) break;
  }

  return { status: "ready", page: { images, nextPageToken: nextToken } };
}
