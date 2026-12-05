import stream = require("node:stream");
import driveClient = require("../shared/drive-client");
import type { OutputFolder } from "./image-compression.types";

const folderMimeType = "application/vnd.google-apps.folder";
const outputFolderName = "optimise";
// Marks the folder as ours, so a folder the user made with the same name is left alone.
const outputFolderOwner = "killobyte";

// Reads what is needed to decide whether a file can be compressed.
async function fetchFileDetails(refreshToken: string, fileId: string) {
  const { data } = await driveClient.createDriveClient(refreshToken).files.get({
    fileId,
    fields: "name, mimeType, size, appProperties",
  });

  return data;
}

// Downloads the original file into memory.
async function downloadFile(refreshToken: string, fileId: string) {
  const { data } = await driveClient.createDriveClient(refreshToken).files.get(
    { fileId, alt: "media" },
    { responseType: "arraybuffer" },
  );

  return Buffer.from(data as unknown as ArrayBuffer);
}

// Returns the folder for compressed copies, creating it the first time.
async function findOrCreateOutputFolder(refreshToken: string): Promise<OutputFolder> {
  const drive = driveClient.createDriveClient(refreshToken);
  const { data } = await drive.files.list({
    q: `name = '${outputFolderName}' and mimeType = '${folderMimeType}' and appProperties has { key='managedBy' and value='${outputFolderOwner}' } and 'root' in parents and trashed = false`,
    fields: "files(id)",
    pageSize: 1,
    spaces: "drive",
  });

  let folderId = data.files?.[0]?.id;
  if (!folderId) {
    const created = await drive.files.create({
      requestBody: {
        name: outputFolderName,
        mimeType: folderMimeType,
        parents: ["root"],
        appProperties: { managedBy: outputFolderOwner },
      },
      fields: "id",
    });
    folderId = created.data.id;
  }

  if (!folderId) throw new Error("Google Drive did not return the output folder.");
  return { id: folderId, name: outputFolderName };
}

type CompressedImageUpload = {
  folderId: string;
  sourceFileId: string;
  fileName: string;
  bytes: Buffer;
};

// Uploads a compressed copy, replacing the earlier copy of the same original if there is one.
async function saveCompressedImage(
  refreshToken: string,
  { folderId, sourceFileId, fileName, bytes }: CompressedImageUpload,
) {
  const drive = driveClient.createDriveClient(refreshToken);
  const { data } = await drive.files.list({
    q: `'${folderId}' in parents and appProperties has { key='sourceFileId' and value='${sourceFileId}' } and trashed = false`,
    fields: "files(id)",
    pageSize: 1,
    spaces: "drive",
  });

  const existingId = data.files?.[0]?.id;
  const requestBody = { name: fileName, mimeType: "image/jpeg", appProperties: { sourceFileId } };
  const media = { mimeType: "image/jpeg", body: stream.Readable.from([bytes]) };
  const fields = "id, name, webViewLink";

  const saved = existingId
    ? await drive.files.update({ fileId: existingId, requestBody, media, fields })
    : await drive.files.create({ requestBody: { ...requestBody, parents: [folderId] }, media, fields });

  return saved.data;
}

export = { fetchFileDetails, downloadFile, findOrCreateOutputFolder, saveCompressedImage };
