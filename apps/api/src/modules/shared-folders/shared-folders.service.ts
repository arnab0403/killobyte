import crypto = require("node:crypto");
import driveCredentialService = require("../drive-credential/drive-credential.service");
import compressionRules = require("../image-compression/image-compression.rules");
import optimizationRepository = require("../optimization/optimization.repository");
import type { JobImage } from "../optimization/optimization.types";
import driveRequest = require("../shared/drive-request");
import serviceAccountClient = require("../shared/service-account-client");
import sharedFoldersRepository = require("./shared-folders.repository");
import type {
  DiscoverySummary,
  SharedDriveItem,
  SharedFolderStatus,
  SharedImage,
  SharedImagePage,
  SharedImageRecord,
  ReadySharedImages,
  SharedImageStatus,
  SharedRoot,
} from "./shared-folders.types";

const folderMimeType = "application/vnd.google-apps.folder";
// Bounds one discovery so a huge share cannot exhaust the server; the page says when the list was cut short.
const maxDiscoveredImages = 5000;
// Stops runaway nesting; real photo folders are rarely more than a few levels deep.
const maxFolderDepth = 20;

// Enough tiles to fill a large screen while keeping each page's database and thumbnail work small.
const imagesPerPage = 60;
// The most images one compression job accepts, which caps "Select all".
const maxImagesPerJob = 1000;
// Sharp enough for review tiles while staying a small download, matching the gallery.
const thumbnailWidthPixels = 400;
// Users whose discovery is running in this process, so a second Refresh does not start a competing one.
const refreshingUserIds = new Set<string>();

type FolderToVisit = { id: string; depth: number };

// Collects the images found during one discovery run.
type DiscoveryState = {
  userId: string;
  discoveryId: string;
  discoveredAt: Date;
  images: Map<string, SharedImageRecord>;
  visitedFolderIds: Set<string>;
  skippedCount: number;
  truncated: boolean;
};

// Compares Google account emails the way Google does: ignoring case, with googlemail.com and gmail.com the same.
function normalizeEmail(email: string) {
  return email.trim().toLowerCase().replace(/@googlemail\.com$/, "@gmail.com");
}

// Decides whether this user shared or owns a top-level item, so one user never sees another user's photos.
function isSharedByUser(item: SharedDriveItem, userEmail: string) {
  const expected = normalizeEmail(userEmail);
  const candidates = [item.sharingUser?.emailAddress, ...(item.owners ?? []).map((owner) => owner.emailAddress)];
  return candidates.some((email) => typeof email === "string" && normalizeEmail(email) === expected);
}

// Adds one file to the discovery when it is an image the compressor accepts; anything else is counted as skipped.
function collectImage(state: DiscoveryState, file: SharedDriveItem, root: SharedRoot) {
  if (!file.id || state.images.has(file.id)) return;
  if (!file.mimeType || !compressionRules.compressibleMimeTypes.includes(file.mimeType)) {
    state.skippedCount += 1;
    return;
  }
  if (state.images.size >= maxDiscoveredImages) {
    state.truncated = true;
    return;
  }
  state.images.set(file.id, {
    userId: state.userId,
    fileId: file.id,
    name: file.name || file.id,
    mimeType: file.mimeType,
    size: file.size ? Number(file.size) : null,
    rootId: root.id,
    rootName: root.name,
    discoveryId: state.discoveryId,
    discoveredAt: state.discoveredAt,
  });
}

// Walks a shared folder and its subfolders breadth-first. Files inside carry no "shared by" field,
// so every image found here is attributed to the user who shared the top-level folder.
async function collectFolderImages(state: DiscoveryState, root: SharedRoot) {
  const queue: FolderToVisit[] = [{ id: root.id, depth: 0 }];
  while (queue.length > 0 && !state.truncated) {
    const folder = queue.shift()!;
    if (state.visitedFolderIds.has(folder.id)) continue;
    state.visitedFolderIds.add(folder.id);

    for (const child of await sharedFoldersRepository.listFolderChildren(folder.id)) {
      if (child.mimeType !== folderMimeType) collectImage(state, child, root);
      else if (child.id && folder.depth < maxFolderDepth) queue.push({ id: child.id, depth: folder.depth + 1 });
    }
  }
}

// Finds every image this user shared with Killobyte, directly or inside folders, and saves it as their index.
async function discoverSharedImages(userId: string, userEmail: string): Promise<DiscoverySummary> {
  const sharedItems = await sharedFoldersRepository.listItemsSharedWithServiceAccount();
  const userItems = sharedItems.filter((item) => item.id && isSharedByUser(item, userEmail));
  const state: DiscoveryState = {
    userId,
    discoveryId: crypto.randomUUID(),
    discoveredAt: new Date(),
    images: new Map(),
    visitedFolderIds: new Set(),
    skippedCount: 0,
    truncated: false,
  };

  for (const item of userItems) {
    const root: SharedRoot = { id: item.id!, name: item.name || item.id! };
    if (item.mimeType === folderMimeType) await collectFolderImages(state, root);
    else collectImage(state, item, root);
    if (state.truncated) break;
  }

  await sharedFoldersRepository.replaceUserImages(userId, [...state.images.values()], state.discoveryId);
  return {
    sharedItemCount: userItems.length,
    folderCount: state.visitedFolderIds.size,
    imageCount: state.images.size,
    skippedCount: state.skippedCount,
    truncated: state.truncated,
  };
}

// Runs a discovery for the Refresh button, or returns null when one is already running for this user.
async function refreshSharedImages(userId: string, userEmail: string) {
  if (refreshingUserIds.has(userId)) return null;
  refreshingUserIds.add(userId);
  try {
    return await discoverSharedImages(userId, userEmail);
  } finally {
    refreshingUserIds.delete(userId);
  }
}

// Decides whether a shared image can join a job, using the same limits the compression worker applies.
function classifySharedImage(image: SharedImageRecord, optimizedFileIds: Set<string>): SharedImageStatus {
  if (optimizedFileIds.has(image.fileId)) return "already-optimized";
  if ((image.size ?? 0) > compressionRules.maxOriginalBytes) return "too-large";
  return "ready";
}

// Reads one page of the user's shared images, marking which are ready, already optimized or too large.
async function listSharedImagePage(userId: string, requestedPage: number): Promise<SharedImagePage> {
  const totalCount = await sharedFoldersRepository.countUserImages(userId);
  const pageCount = Math.max(1, Math.ceil(totalCount / imagesPerPage));
  const page = Math.min(requestedPage, pageCount);
  const records = await sharedFoldersRepository.findUserImagePage(userId, (page - 1) * imagesPerPage, imagesPerPage);
  const optimizedFileIds = await optimizationRepository.findOptimizedFileIds(userId, records.map((record) => record.fileId));

  const images = records.map((record): SharedImage => ({
    id: record.fileId,
    name: record.name,
    mimeType: record.mimeType,
    size: record.size,
    folderName: record.rootName,
    status: classifySharedImage(record, optimizedFileIds),
  }));
  return { images, page, pageCount, totalCount };
}

// Lists the user's ready images across every page for "Select all", up to one job's worth.
async function listReadySharedImages(userId: string): Promise<ReadySharedImages> {
  const records = await sharedFoldersRepository.findUserImagePage(userId, 0, maxDiscoveredImages);
  const optimizedFileIds = await optimizationRepository.findOptimizedFileIds(userId, records.map((record) => record.fileId));
  const ready = records.filter((record) => classifySharedImage(record, optimizedFileIds) === "ready");
  return {
    images: ready.slice(0, maxImagesPerJob).map((record) => ({ id: record.fileId, name: record.name })),
    readyCount: ready.length,
  };
}

// Tells the page where to share, how many images are known, and whether the user's grant can save copies.
async function describeSharedFolderStatus(userId: string): Promise<SharedFolderStatus> {
  const [imageCount, lastDiscoveredAt, connection] = await Promise.all([
    sharedFoldersRepository.countUserImages(userId),
    sharedFoldersRepository.findLastDiscoveryTime(userId),
    driveCredentialService.readDriveConnection(userId),
  ]);
  return {
    serviceAccountEmail: serviceAccountClient.readServiceAccountEmail(),
    imageCount,
    lastDiscoveredAt,
    canSaveCopies: Boolean(connection?.canUpload),
  };
}

// Returns a preview only for an image in this user's index, so guessing another person's file ID gets nothing.
async function readOwnedThumbnail(userId: string, fileId: string) {
  const image = await sharedFoldersRepository.findUserImage(userId, fileId);
  if (!image) return null;
  return sharedFoldersRepository.fetchThumbnail(fileId, thumbnailWidthPixels);
}

// Accepts a job selection only when every image is in this user's index, and takes the names from the index
// instead of the browser. Returns null when any image is not the user's.
async function resolveSharedJobImages(userId: string, fileIds: string[]): Promise<JobImage[] | null> {
  const owned = await sharedFoldersRepository.findUserImages(userId, fileIds);
  const namesById = new Map(owned.map((image) => [image.fileId, image.name]));
  if (fileIds.some((fileId) => !namesById.has(fileId))) return null;
  return fileIds.map((fileId) => ({ id: fileId, name: namesById.get(fileId)! }));
}

// Replaces a service-account failure with a plain error. The worker treats a rejected grant as the user's own
// Drive connection failing and deletes it, which must never happen because of the service account.
function hideServiceAccountStatus(error: unknown): never {
  throw new Error(`The shared original could not be read (Google status ${driveRequest.readErrorStatus(error) ?? "none"}).`);
}

// Reads a shared original's details for the compression worker.
async function fetchSharedOriginalDetails(fileId: string) {
  try {
    return await sharedFoldersRepository.fetchSharedFileDetails(fileId);
  } catch (error) {
    return hideServiceAccountStatus(error);
  }
}

// Downloads a shared original for the compression worker.
async function downloadSharedOriginal(fileId: string) {
  try {
    return await sharedFoldersRepository.downloadSharedFile(fileId);
  } catch (error) {
    return hideServiceAccountStatus(error);
  }
}

export = {
  resolveSharedJobImages,
  fetchSharedOriginalDetails,
  downloadSharedOriginal,
  normalizeEmail,
  isSharedByUser,
  discoverSharedImages,
  refreshSharedImages,
  classifySharedImage,
  listSharedImagePage,
  listReadySharedImages,
  describeSharedFolderStatus,
  readOwnedThumbnail,
  maxDiscoveredImages,
  imagesPerPage,
};
