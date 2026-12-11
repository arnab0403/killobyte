import credentialRepository = require("../drive-credential/drive-credential.repository");
import driveClient = require("../shared/drive-client");
import type { FolderContents, PickedFileDetails } from "./drive-picker.types";

// One page is enough to answer the trial question; hasMore marks folders with even more images.
const folderImagePageSize = 1000;

// Reads one picked file's details. Under drive.file this works only for files the user picked or Killobyte created.
async function fetchPickedFile(refreshToken: string, fileId: string): Promise<PickedFileDetails> {
  const { data } = await driveClient.createDriveClient(refreshToken).files.get({
    fileId,
    fields: "id, name, mimeType, size, thumbnailLink, appProperties",
  });
  return data;
}

// Counts the images Killobyte can see inside a picked folder. Under drive.file this shows whether
// picking a folder also shares the files in it. The ID is already validated as Drive-ID characters.
async function countFolderImages(refreshToken: string, folderId: string): Promise<FolderContents> {
  const { data } = await driveClient.createDriveClient(refreshToken).files.list({
    q: `'${folderId}' in parents and mimeType contains 'image/' and trashed = false`,
    fields: "nextPageToken, files(id)",
    pageSize: folderImagePageSize,
  });
  return { imageCount: data.files?.length ?? 0, hasMore: Boolean(data.nextPageToken) };
}

// Exchanges the stored refresh token for a short-lived token the browser's Google Picker can use.
function fetchAccessToken(refreshToken: string) {
  return driveClient.readAccessToken(refreshToken);
}

// Reads the Drive permissions stored for the account, so the trial page can show that drive.readonly is absent.
async function findGrantedScopes(userId: string) {
  const credential = await credentialRepository.findCredential(userId);
  return credential?.scopes ?? [];
}

export = { fetchPickedFile, countFolderImages, fetchAccessToken, findGrantedScopes };
