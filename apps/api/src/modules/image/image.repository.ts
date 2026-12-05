import driveClient = require("../shared/drive-client");

// Fetches the details, but not the contents, of one page of images that are not in the trash.
async function fetchImagePage(refreshToken: string, pageSize: number, pageToken: string | undefined) {
  const { data } = await driveClient.createDriveClient(refreshToken).files.list({
    q: "mimeType contains 'image/' and trashed = false",
    fields: "nextPageToken, files(id, name, mimeType, size, thumbnailLink)",
    // Puts the images using the most storage in the first page.
    orderBy: "quotaBytesUsed desc",
    spaces: "drive",
    pageSize,
    ...(pageToken ? { pageToken } : {}),
  });

  return { files: data.files ?? [], nextPageToken: data.nextPageToken ?? null };
}

export = { fetchImagePage };
