import databaseService = require("../database/database.service");
import serviceAccountClient = require("../shared/service-account-client");
import type { SharedDriveItem, SharedImageRecord } from "./shared-folders.types";

// Asks Drive for who owns and who shared each item, which decides which user an item belongs to.
const itemFields = "id, name, mimeType, size, owners(emailAddress), sharingUser(emailAddress)";
// Drive's largest page size, so big folders need as few requests as possible.
const drivePageSize = 1000;
// Keeps each database write a manageable size for very large folders.
const writeBatchSize = 500;
// Drive IDs use only these characters; anything else must never reach a Drive query.
const driveIdPattern = /^[\w-]+$/;

// Opens the index of images users shared with Killobyte.
function sharedImages() {
  return databaseService.getDatabase().collection<SharedImageRecord>("sharedFolderImages");
}

// Keeps one entry per user and file, and supports listing a user's images in a stable order.
async function ensureIndexes() {
  await sharedImages().createIndex({ userId: 1, fileId: 1 }, { unique: true });
  await sharedImages().createIndex({ userId: 1, rootName: 1, name: 1 });
}

// Reads every page of a Drive query made as the service account.
async function listAllPages(query: string): Promise<SharedDriveItem[]> {
  const drive = serviceAccountClient.createServiceAccountDrive();
  const items: SharedDriveItem[] = [];
  let pageToken: string | undefined;
  do {
    const { data } = await drive.files.list({
      q: query,
      fields: `nextPageToken, files(${itemFields})`,
      pageSize: drivePageSize,
      supportsAllDrives: true,
      includeItemsFromAllDrives: true,
      ...(pageToken ? { pageToken } : {}),
    });
    items.push(...(data.files ?? []));
    pageToken = data.nextPageToken ?? undefined;
  } while (pageToken);
  return items;
}

// Lists every item shared directly with the service account, from all users; the service keeps only the caller's.
function listItemsSharedWithServiceAccount() {
  return listAllPages("sharedWithMe = true and trashed = false");
}

// Lists the files and subfolders directly inside one shared folder.
function listFolderChildren(folderId: string) {
  if (!driveIdPattern.test(folderId)) throw new Error("Refusing to query Drive with an invalid folder ID.");
  return listAllPages(`'${folderId}' in parents and trashed = false`);
}

// Saves a fresh discovery for one user, then removes images from earlier discoveries that are no longer shared.
async function replaceUserImages(userId: string, images: SharedImageRecord[], discoveryId: string) {
  for (let start = 0; start < images.length; start += writeBatchSize) {
    const batch = images.slice(start, start + writeBatchSize);
    await sharedImages().bulkWrite(batch.map((image) => ({
      updateOne: { filter: { userId, fileId: image.fileId }, update: { $set: image }, upsert: true },
    })), { ordered: false });
  }
  await sharedImages().deleteMany({ userId, discoveryId: { $ne: discoveryId } });
}

// Counts a user's indexed images, for page numbers.
function countUserImages(userId: string) {
  return sharedImages().countDocuments({ userId });
}

// Reads one page of a user's indexed images, grouped by shared folder and then by name.
function findUserImagePage(userId: string, skip: number, limit: number) {
  return sharedImages()
    .find<SharedImageRecord>({ userId }, { projection: { _id: 0 } })
    .sort({ rootName: 1, name: 1, fileId: 1 })
    .skip(skip)
    .limit(limit)
    .toArray();
}

// Finds one image only when it is in this user's index, which is the ownership check for every file request.
function findUserImage(userId: string, fileId: string) {
  return sharedImages().findOne<SharedImageRecord>({ userId, fileId }, { projection: { _id: 0 } });
}

// Finds which of the requested files are in this user's index, for checking a whole job selection at once.
function findUserImages(userId: string, fileIds: string[]) {
  return sharedImages().find<SharedImageRecord>({ userId, fileId: { $in: fileIds } }, { projection: { _id: 0 } }).toArray();
}

// Reads what the compressor needs to know about a shared original, as the service account.
async function fetchSharedFileDetails(fileId: string) {
  if (!driveIdPattern.test(fileId)) throw new Error("Refusing to query Drive with an invalid file ID.");
  const { data } = await serviceAccountClient.createServiceAccountDrive().files.get({
    fileId,
    fields: "name, mimeType, size, appProperties",
    supportsAllDrives: true,
  });
  return data;
}

// Downloads a shared original into memory as the service account.
async function downloadSharedFile(fileId: string) {
  if (!driveIdPattern.test(fileId)) throw new Error("Refusing to query Drive with an invalid file ID.");
  const { data } = await serviceAccountClient.createServiceAccountDrive().files.get(
    { fileId, alt: "media", supportsAllDrives: true },
    { responseType: "arraybuffer" },
  );
  return Buffer.from(data as unknown as ArrayBuffer);
}

// Returns when the user's index was last rebuilt, or null when they never ran a discovery.
async function findLastDiscoveryTime(userId: string) {
  const latest = await sharedImages().findOne({ userId }, { sort: { discoveredAt: -1 }, projection: { discoveredAt: 1 } });
  return latest?.discoveredAt ?? null;
}

// Accepts only Google's own preview host, so the service account's token is never sent anywhere else.
function isGooglePreviewUrl(link: string) {
  try {
    const url = new URL(link);
    return url.protocol === "https:" && url.hostname.endsWith(".googleusercontent.com");
  } catch {
    return false;
  }
}

// Downloads a small preview of a shared image as the service account, since Drive's preview links
// do not load in a browser for private files. Returns null when Drive has no preview for the file.
async function fetchThumbnail(fileId: string, widthPixels: number) {
  if (!driveIdPattern.test(fileId)) throw new Error("Refusing to query Drive with an invalid file ID.");
  const drive = serviceAccountClient.createServiceAccountDrive();
  const { data } = await drive.files.get({ fileId, fields: "thumbnailLink", supportsAllDrives: true });
  if (!data.thumbnailLink || !isGooglePreviewUrl(data.thumbnailLink)) return null;

  const accessToken = await serviceAccountClient.readServiceAccountAccessToken();
  const previewUrl = data.thumbnailLink.replace(/=s\d+$/, `=s${widthPixels}`);
  // Redirects are refused, so the token cannot follow a redirect to another host.
  const response = await fetch(previewUrl, { headers: { Authorization: `Bearer ${accessToken}` }, redirect: "error" });
  if (!response.ok) return null;
  return {
    bytes: Buffer.from(await response.arrayBuffer()),
    contentType: response.headers.get("content-type") ?? "image/jpeg",
  };
}

export = {
  ensureIndexes,
  listItemsSharedWithServiceAccount,
  listFolderChildren,
  replaceUserImages,
  countUserImages,
  findUserImagePage,
  findUserImage,
  findUserImages,
  fetchSharedFileDetails,
  downloadSharedFile,
  findLastDiscoveryTime,
  fetchThumbnail,
};
