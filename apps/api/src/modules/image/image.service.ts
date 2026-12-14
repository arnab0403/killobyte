import optimizationRepository = require("../optimization/optimization.repository");
import imageCursor = require("./image.cursor");
import imageRepository = require("./image.repository");
import type { ImageCursor } from "./image.cursor";
import type { DriveImage, DriveImagePage } from "./image.types";

// How many eligible images the gallery receives when enough can be found.
const imagesPerResponse = 50;
// Keeps the Drive request size fixed so cursors can resume within the same page.
const drivePageSize = 100;
// Bounds the work of a request when most of a user's Drive is already optimized.
const maxDriveCallsPerResponse = 8;
// Large enough to stay sharp in the gallery tiles while remaining a small preview.
const thumbnailWidthPixels = 400;

type DriveFile = Awaited<ReturnType<typeof imageRepository.fetchImagePage>>["files"][number];

// Asks for a bigger preview, since Google's link ends with a small default size such as "=s220".
function resizeThumbnailLink(thumbnailLink: string) {
  return thumbnailLink.replace(/=s\d+$/, `=s${thumbnailWidthPixels}`);
}

// Converts complete Drive entries while leaving incomplete entries in the scan order.
function toDriveImage(file: DriveFile): DriveImage | null {
  const { id, name, mimeType, size, thumbnailLink } = file;
  if (!id || !name || !mimeType) return null;

  return {
    id,
    name,
    mimeType,
    size: size ?? null,
    thumbnailLink: thumbnailLink ? resizeThumbnailLink(thumbnailLink) : null,
  };
}

// Fills a gallery page in Drive order and resumes from the first unscanned entry.
// imagesWanted lets the browser top up a short page with exactly the number still missing.
async function listImagePage(
  userId: string,
  refreshToken: string,
  startCursor: ImageCursor | null,
  imagesWanted: number = imagesPerResponse,
): Promise<DriveImagePage> {
  const images: DriveImage[] = [];
  let cursor: ImageCursor = startCursor ?? { driveToken: null, skip: 0 };

  for (let driveCalls = 0; driveCalls < maxDriveCallsPerResponse; driveCalls += 1) {
    const { files, nextPageToken } = await imageRepository.fetchImagePage(
      refreshToken, drivePageSize, cursor.driveToken ?? undefined,
    );

    const unscannedFiles = files.slice(cursor.skip);
    const candidates = unscannedFiles.map(toDriveImage);
    const candidateIds = candidates.flatMap(
      // Batches the optimization lookup for entries that could appear in the gallery.
      (image) => (image ? [image.id] : []),
    );
    const optimizedFileIds = await optimizationRepository.findOptimizedFileIds(userId, candidateIds);

    for (let index = 0; index < candidates.length; index += 1) {
      const image = candidates[index];
      if (!image || optimizedFileIds.has(image.id)) continue;
      images.push(image);

      if (images.length === imagesWanted) {
        const positionInDrivePage = cursor.skip + index + 1;
        // Resume on the current Drive page when it still has unscanned entries.
        if (positionInDrivePage < files.length) {
          return { images, nextPageToken: imageCursor.encodeCursor({ driveToken: cursor.driveToken, skip: positionInDrivePage }) };
        }
        return { images, nextPageToken: nextPageToken ? imageCursor.encodeCursor({ driveToken: nextPageToken, skip: 0 }) : null };
      }
    }

    if (!nextPageToken) return { images, nextPageToken: null };
    cursor = { driveToken: nextPageToken, skip: 0 };
  }

  // Lets the browser continue the scan when the per-response limit is reached.
  return { images, nextPageToken: imageCursor.encodeCursor(cursor) };
}

export = { listImagePage, drivePageSize, imagesPerResponse };
