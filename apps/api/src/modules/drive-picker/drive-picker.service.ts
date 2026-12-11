import compressionRules = require("../image-compression/image-compression.rules");
import driveRequest = require("../shared/drive-request");
import optimizationRepository = require("../optimization/optimization.repository");
import pickerRepository = require("./drive-picker.repository");
import type { FolderContents, PickedFileDetails, PickedImage, PickedImageStatus } from "./drive-picker.types";

const folderMimeType = "application/vnd.google-apps.folder";

// Keeps a large selection quick without sending Google a burst of parallel requests.
const maxConcurrentLookups = 8;
// Large enough to stay sharp in review tiles while remaining a small preview, matching the gallery.
const thumbnailWidthPixels = 400;
// Google answers with these when Killobyte has no access to a file, which under drive.file means it was not picked.
const noAccessStatuses = new Set([403, 404]);

// Runs a lookup for every item with a bounded number in flight, keeping results in input order.
async function mapWithConcurrency<Item, Result>(items: Item[], limit: number, run: (item: Item) => Promise<Result>) {
  const results = new Array<Result>(items.length);
  let nextIndex = 0;
  // Takes the next unclaimed item until none are left.
  async function work() {
    while (nextIndex < items.length) {
      const index = nextIndex;
      nextIndex += 1;
      results[index] = await run(items[index]!);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, work));
  return results;
}

// Decides whether a picked file can join a job, using the same limits the compression worker applies.
function classifyPickedFile(file: PickedFileDetails, fileId: string, optimizedFileIds: Set<string>): PickedImageStatus {
  if (file.appProperties?.sourceFileId) return "compressed-copy";
  if (optimizedFileIds.has(fileId)) return "already-optimized";
  if (!compressionRules.compressibleMimeTypes.includes(file.mimeType ?? "")) return "unsupported-type";
  if (Number(file.size ?? 0) > compressionRules.maxOriginalBytes) return "too-large";
  return "ready";
}

// Asks for a bigger preview, since Google's link ends with a small default size such as "=s220".
function resizeThumbnailLink(thumbnailLink: string | null | undefined) {
  return thumbnailLink ? thumbnailLink.replace(/=s\d+$/, `=s${thumbnailWidthPixels}`) : null;
}

// Reads one picked file, reporting a file Killobyte cannot see instead of failing the whole selection.
async function readPickedFile(refreshToken: string, fileId: string) {
  try {
    return await pickerRepository.fetchPickedFile(refreshToken, fileId);
  } catch (error) {
    if (driveRequest.isDriveAuthorizationError(error)) throw error;
    if (noAccessStatuses.has(driveRequest.readErrorStatus(error) ?? 0)) return null;
    throw error;
  }
}

// Reads a picked file and, when it is a folder, counts the images Killobyte can see inside it.
async function readPickedEntry(refreshToken: string, fileId: string) {
  const file = await readPickedFile(refreshToken, fileId);
  if (!file || file.mimeType !== folderMimeType) return { file, folderContents: null };
  const folderContents: FolderContents = await pickerRepository.countFolderImages(refreshToken, fileId);
  return { file, folderContents };
}

// Describes every picked file for the review screen, so only eligible images are sent to a job.
async function describePickedImages(userId: string, refreshToken: string, fileIds: string[]): Promise<PickedImage[]> {
  const [entries, optimizedFileIds] = await Promise.all([
    mapWithConcurrency(fileIds, maxConcurrentLookups, (fileId) => readPickedEntry(refreshToken, fileId)),
    optimizationRepository.findOptimizedFileIds(userId, fileIds),
  ]);

  return fileIds.map((fileId, index): PickedImage => {
    const { file, folderContents } = entries[index]!;
    if (!file) {
      return {
        id: fileId, name: fileId, mimeType: null, size: null, thumbnailLink: null, status: "not-accessible", folderContents: null,
      };
    }
    return {
      id: fileId,
      name: file.name || fileId,
      mimeType: file.mimeType ?? null,
      size: file.size ?? null,
      thumbnailLink: resizeThumbnailLink(file.thumbnailLink),
      status: folderContents ? "folder" : classifyPickedFile(file, fileId, optimizedFileIds),
      folderContents,
    };
  });
}

// Gives the trial page a fresh Picker token together with the account's stored Drive permissions.
async function createPickerSession(userId: string, refreshToken: string) {
  const [token, grantedScopes] = await Promise.all([
    pickerRepository.fetchAccessToken(refreshToken),
    pickerRepository.findGrantedScopes(userId),
  ]);
  return { ...token, grantedScopes };
}

export = { mapWithConcurrency, classifyPickedFile, describePickedImages, createPickerSession };
