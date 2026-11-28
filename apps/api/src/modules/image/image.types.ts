// One Drive image as returned to API clients.
export type DriveImage = {
  id: string;
  name: string;
  mimeType: string;
  // Bytes as text, the way Google sends it. Null when Drive reports no size.
  size: string | null;
  // Temporary Google address of a small preview. Null when Drive has none.
  thumbnailLink: string | null;
};

// One batch of images and the marker needed to request the next batch.
export type DriveImagePage = {
  images: DriveImage[];
  nextPageToken: string | null;
};
