import imageRepository = require("./image.repository");
import type { DriveImage, DriveImagePage } from "./image.types";

const imagesPerPage = 20;
// Large enough to stay sharp in the gallery tiles while remaining a small preview.
const thumbnailWidthPixels = 400;

// Asks for a bigger preview, since Google's link ends with a small default size such as "=s220".
function resizeThumbnailLink(thumbnailLink: string) {
  return thumbnailLink.replace(/=s\d+$/, `=s${thumbnailWidthPixels}`);
}

// Returns one batch of image details, starting where the page token left off.
async function listImagePage(accessToken: string, pageToken: string | undefined): Promise<DriveImagePage> {
  const { files, nextPageToken } = await imageRepository.fetchImagePage(accessToken, imagesPerPage, pageToken);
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

  return { images, nextPageToken };
}

export = { listImagePage };
