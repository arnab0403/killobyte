import optimizationRepository = require("../optimization/optimization.repository");
import imageRepository = require("./image.repository");
import type { DriveImage, DriveImagePage } from "./image.types";

const imagesPerPage = 20;
// Large enough to stay sharp in the gallery tiles while remaining a small preview.
const thumbnailWidthPixels = 400;

// Asks for a bigger preview, since Google's link ends with a small default size such as "=s220".
function resizeThumbnailLink(thumbnailLink: string) {
  return thumbnailLink.replace(/=s\d+$/, `=s${thumbnailWidthPixels}`);
}

// Removes tracked originals and copies while preserving Drive's pagination cursor.
async function listImagePage(userId: string, refreshToken: string, pageToken: string | undefined): Promise<DriveImagePage> {
  const { files, nextPageToken } = await imageRepository.fetchImagePage(refreshToken, imagesPerPage, pageToken);
  const images: DriveImage[] = [];

  for (const { id, name, mimeType, size, thumbnailLink } of files) {
    if (!id || !name || !mimeType) continue;
    images.push({
      id,
      name,
      mimeType,
      size: size ?? null,
      thumbnailLink: thumbnailLink ? resizeThumbnailLink(thumbnailLink) : null,
    });
  }

  const pageFileIds = images.map(
    // Restricts the optimization lookup to files that can be shown on this page.
    (image) => image.id,
  );
  const optimizedFileIds = await optimizationRepository.findOptimizedFileIds(userId, pageFileIds);
  return {
    images: images.filter(
      // Leaves images eligible when there is no successful result for this user.
      (image) => !optimizedFileIds.has(image.id),
    ),
    nextPageToken,
  };
}

export = { listImagePage };
