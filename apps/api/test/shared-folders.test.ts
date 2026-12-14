import assert = require("node:assert/strict");
import test = require("node:test");
import sharedFoldersController = require("../src/modules/shared-folders/shared-folders.controller");
import sharedFoldersRepository = require("../src/modules/shared-folders/shared-folders.repository");
import sharedFoldersService = require("../src/modules/shared-folders/shared-folders.service");
import type { SharedDriveItem, SharedImageRecord } from "../src/modules/shared-folders/shared-folders.types";

const folder = "application/vnd.google-apps.folder";

type FakeDrive = { shared: SharedDriveItem[]; children: Record<string, SharedDriveItem[]> };

// Runs a discovery against a fake Drive and returns what would have been saved, restoring the real repository after.
async function discoverWith(drive: FakeDrive, userEmail: string) {
  const original = { ...sharedFoldersRepository };
  const saved: SharedImageRecord[] = [];
  // Serves the fake top-level shares and folder contents instead of calling Google.
  sharedFoldersRepository.listItemsSharedWithServiceAccount = async () => drive.shared;
  sharedFoldersRepository.listFolderChildren = async (folderId) => drive.children[folderId] ?? [];
  // Captures the index instead of writing to MongoDB.
  sharedFoldersRepository.replaceUserImages = async (_userId, images) => {
    saved.push(...images);
  };
  try {
    const summary = await sharedFoldersService.discoverSharedImages("user-a", userEmail);
    return { summary, saved };
  } finally {
    Object.assign(sharedFoldersRepository, original);
  }
}

// Confirms emails match regardless of case and the googlemail.com alias.
function verifyEmailMatching() {
  assert.equal(sharedFoldersService.normalizeEmail("  Alice@GoogleMail.com "), "alice@gmail.com");
  const sharedByAlice = { id: "1", sharingUser: { emailAddress: "ALICE@gmail.com" } };
  const ownedByAlice = { id: "2", owners: [{ emailAddress: "alice@googlemail.com" }] };
  const fromBob = { id: "3", sharingUser: { emailAddress: "bob@gmail.com" }, owners: [{ emailAddress: "bob@gmail.com" }] };
  const noPeople = { id: "4" };
  assert.equal(sharedFoldersService.isSharedByUser(sharedByAlice, "alice@gmail.com"), true);
  assert.equal(sharedFoldersService.isSharedByUser(ownedByAlice, "alice@gmail.com"), true);
  assert.equal(sharedFoldersService.isSharedByUser(fromBob, "alice@gmail.com"), false);
  assert.equal(sharedFoldersService.isSharedByUser(noPeople, "alice@gmail.com"), false);
}

// Confirms a user gets images from their own folders and files, including subfolders, and never another user's.
async function verifyDiscoveryKeepsOnlyTheUsersImages() {
  const { summary, saved } = await discoverWith({
    shared: [
      { id: "trip", name: "Trip", mimeType: folder, sharingUser: { emailAddress: "alice@gmail.com" } },
      { id: "bob-photo", name: "bob.jpg", mimeType: "image/jpeg", sharingUser: { emailAddress: "bob@gmail.com" } },
      { id: "single", name: "single.png", mimeType: "image/png", owners: [{ emailAddress: "Alice@gmail.com" }] },
    ],
    children: {
      // Files inside a shared folder carry no sharingUser, like real Drive results.
      trip: [
        { id: "beach", name: "beach.jpg", mimeType: "image/jpeg", size: "1200" },
        { id: "day2", name: "Day 2", mimeType: folder },
        { id: "notes", name: "notes.pdf", mimeType: "application/pdf" },
        { id: "anim", name: "anim.gif", mimeType: "image/gif" },
      ],
      day2: [
        { id: "sunset", name: "sunset.webp", mimeType: "image/webp" },
        { id: "beach", name: "beach.jpg", mimeType: "image/jpeg", size: "1200" },
      ],
    },
  }, "alice@gmail.com");

  assert.deepEqual(saved.map((image) => image.fileId).sort(), ["beach", "single", "sunset"]);
  assert.equal(saved.find((image) => image.fileId === "sunset")!.rootId, "trip");
  assert.equal(saved.find((image) => image.fileId === "beach")!.size, 1200);
  assert.ok(saved.every((image) => image.userId === "user-a"));
  assert.deepEqual(summary, { sharedItemCount: 2, folderCount: 2, imageCount: 3, skippedCount: 2, truncated: false });
}

// Confirms a folder that contains itself is visited once instead of looping forever.
async function verifyFolderCyclesStop() {
  const { summary } = await discoverWith({
    shared: [{ id: "loop", name: "Loop", mimeType: folder, sharingUser: { emailAddress: "alice@gmail.com" } }],
    children: { loop: [{ id: "loop", name: "Loop", mimeType: folder }, { id: "a", name: "a.jpg", mimeType: "image/jpeg" }] },
  }, "alice@gmail.com");
  assert.equal(summary.folderCount, 1);
  assert.equal(summary.imageCount, 1);
}

// Confirms a very large share is cut at the limit and reported as cut, instead of growing without bound.
async function verifyLargeSharesAreCapped() {
  const limit = sharedFoldersService.maxDiscoveredImages;
  const manyImages = Array.from({ length: limit + 5 }, (_, index) => ({ id: `img${index}`, name: `${index}.jpg`, mimeType: "image/jpeg" }));
  const { summary, saved } = await discoverWith({
    shared: [{ id: "big", name: "Big", mimeType: folder, sharingUser: { emailAddress: "alice@gmail.com" } }],
    children: { big: manyImages },
  }, "alice@gmail.com");
  assert.equal(saved.length, limit);
  assert.equal(summary.truncated, true);
}

// Confirms the page number defaults to 1 and anything that is not a sensible number is refused.
function verifyPageNumbers() {
  assert.equal(sharedFoldersController.readPageNumber(undefined), 1);
  assert.equal(sharedFoldersController.readPageNumber("3"), 3);
  for (const bad of ["0", "-1", "1.5", "abc", "1001", ["2"]]) assert.equal(sharedFoldersController.readPageNumber(bad), null);
}

// Confirms shared images get the worker's limits and the user's optimization history.
function verifyClassification() {
  const image = { userId: "u", fileId: "a", name: "a.jpg", mimeType: "image/jpeg", size: 1000, rootId: "r", rootName: "R", discoveryId: "d", discoveredAt: new Date() };
  assert.equal(sharedFoldersService.classifySharedImage(image, new Set()), "ready");
  assert.equal(sharedFoldersService.classifySharedImage(image, new Set(["a"])), "already-optimized");
  assert.equal(sharedFoldersService.classifySharedImage({ ...image, size: 50 * 1024 * 1024 + 1 }, new Set()), "too-large");
}

// Confirms a thumbnail is fetched only for a file in the user's own index, so guessed IDs reach no one's photos.
async function verifyThumbnailOwnership() {
  const original = { ...sharedFoldersRepository };
  const fetched: string[] = [];
  // Pretends the user's index holds only "mine".
  sharedFoldersRepository.findUserImage = async (_userId, fileId) => (fileId === "mine" ? ({ fileId } as SharedImageRecord) : null);
  // Records which files would have been downloaded from Drive.
  sharedFoldersRepository.fetchThumbnail = async (fileId) => {
    fetched.push(fileId);
    return { bytes: Buffer.from("x"), contentType: "image/jpeg" };
  };
  try {
    assert.equal(await sharedFoldersService.readOwnedThumbnail("user-a", "someone-elses"), null);
    assert.ok(await sharedFoldersService.readOwnedThumbnail("user-a", "mine"));
    assert.deepEqual(fetched, ["mine"]);
  } finally {
    Object.assign(sharedFoldersRepository, original);
  }
}

// Confirms a second Refresh for the same user is refused while the first is still running.
async function verifyRefreshRunsOncePerUser() {
  const original = { ...sharedFoldersRepository };
  let releaseListing: () => void = () => {};
  // Holds the first discovery open until the test releases it.
  sharedFoldersRepository.listItemsSharedWithServiceAccount = () => new Promise((resolve) => {
    releaseListing = () => resolve([]);
  });
  // Discards the index instead of writing to MongoDB.
  sharedFoldersRepository.replaceUserImages = async () => {};
  try {
    const first = sharedFoldersService.refreshSharedImages("user-a", "alice@gmail.com");
    assert.equal(await sharedFoldersService.refreshSharedImages("user-a", "alice@gmail.com"), null);
    releaseListing();
    assert.equal((await first)?.imageCount, 0);
  } finally {
    Object.assign(sharedFoldersRepository, original);
  }
}

test("page numbers default to 1 and reject nonsense", verifyPageNumbers);
test("shared images are classified with the worker's limits", verifyClassification);
test("thumbnails are fetched only for the user's own images", verifyThumbnailOwnership);
test("a second refresh for the same user is refused while one runs", verifyRefreshRunsOncePerUser);
test("emails match regardless of case and the googlemail alias", verifyEmailMatching);
test("discovery keeps only the signed-in user's images, including subfolders", verifyDiscoveryKeepsOnlyTheUsersImages);
test("folder cycles are visited once", verifyFolderCyclesStop);
test("very large shares are capped and reported", verifyLargeSharesAreCapped);
