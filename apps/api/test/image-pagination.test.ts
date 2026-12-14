import assert = require("node:assert/strict");
import test = require("node:test");
import imageCursor = require("../src/modules/image/image.cursor");
import imageRepository = require("../src/modules/image/image.repository");
import imageService = require("../src/modules/image/image.service");
import optimizationRepository = require("../src/modules/optimization/optimization.repository");
import type { ImageCursor } from "../src/modules/image/image.cursor";
import type { DriveImagePage } from "../src/modules/image/image.types";

// Builds the expected Drive IDs for a half-open range of positions.
function imageIds(start: number, end: number): string[] {
  return Array.from({ length: end - start },
    // Keeps the expected listing order independent of the pagination implementation.
    (_, index) => `img-${start + index}`,
  );
}

// Exercises pagination against a predictable Drive list and per-user optimization results.
async function withDriveFiles(total: number, optimized: Set<string>, verify: (driveCallCount: () => number) => Promise<void>) {
  const files = imageIds(0, total).map(
    // Gives every fake Drive file the metadata needed by the gallery.
    (id) => ({ id, name: `${id}.jpg`, mimeType: "image/jpeg", size: "1000", thumbnailLink: null }),
  );
  const fetchImagePage = test.mock.method(
    imageRepository,
    "fetchImagePage",
    // Uses the provider token as an offset so the same page can be fetched repeatedly.
    async (_refreshToken: string, pageSize: number, pageToken: string | undefined) => {
      assert.equal(pageSize, 100);
      const start = pageToken === undefined ? 0 : Number(pageToken);
      const end = start + pageSize;
      return {
        files: files.slice(start, end),
        nextPageToken: end < files.length ? String(end) : null,
      };
    },
  );
  const findOptimizedFileIds = test.mock.method(
    optimizationRepository,
    "findOptimizedFileIds",
    // Returns only optimized IDs among the candidates in the current Drive page.
    async (userId: string, ids: string[]) => {
      assert.equal(userId, "gallery-user");
      return new Set(ids.filter(
        // Ensures the service looks up every page's candidates as a batch.
        (id) => optimized.has(id),
      ));
    },
  );

  try {
    await verify(
      // Lets the scan-limit check count only this fixture's Drive calls.
      () => fetchImagePage.mock.callCount(),
    );
    assert.equal(findOptimizedFileIds.mock.callCount(), fetchImagePage.mock.callCount());
  } finally {
    findOptimizedFileIds.mock.restore();
    fetchImagePage.mock.restore();
  }
}

// Keeps all test requests scoped to the same account and fake Drive token.
function readPage(cursor: ImageCursor | null = null) {
  return imageService.listImagePage("gallery-user", "test-token", cursor);
}

// Extracts the returned IDs to compare them with the original Drive order.
function returnedIds(page: DriveImagePage) {
  return page.images.map(
    // Uses the original file ID regardless of metadata changes.
    (image) => image.id,
  );
}

// Follows opaque cursors until Drive ends and detects a cursor that fails to advance.
async function readAllPages() {
  const ids: string[] = [];
  const seenTokens = new Set<string>();
  let page = await readPage();

  while (true) {
    ids.push(...returnedIds(page));
    const token = page.nextPageToken;
    if (token === null) return { ids, nextPageToken: token };

    assert.equal(seenTokens.has(token), false, "The next cursor must advance.");
    seenTokens.add(token);
    const cursor = imageCursor.decodeCursor(token, 100);
    assert.ok(cursor);
    page = await readPage(cursor);
  }
}

// Checks the full and final pages of a listing without optimization results.
async function verifyUnoptimizedListing() {
  await withDriveFiles(250, new Set(),
    // Verifies an in-page cursor and the complete ordered traversal.
    async () => {
      const firstPage = await readPage();
      assert.deepEqual(returnedIds(firstPage), imageIds(0, 50));
      assert.ok(firstPage.nextPageToken);
      assert.deepEqual(imageCursor.decodeCursor(firstPage.nextPageToken, 100), { driveToken: null, skip: 50 });
      assert.deepEqual(await readAllPages(), { ids: imageIds(0, 250), nextPageToken: null });
    },
  );
}

// Checks that optimized images are replaced by later eligible files on the same page.
async function verifyPartiallyOptimizedListing() {
  await withDriveFiles(100, new Set(imageIds(0, 5)),
    // Confirms the first five filtered entries still count toward the Drive offset.
    async () => {
      const page = await readPage();
      assert.deepEqual(returnedIds(page), imageIds(5, 55));
      assert.ok(page.nextPageToken);
      assert.deepEqual(imageCursor.decodeCursor(page.nextPageToken, 100), { driveToken: null, skip: 55 });
    },
  );
}

// Checks that the first response can fill across a wholly optimized Drive page.
async function verifyScanningPastOptimizedPages() {
  await withDriveFiles(300, new Set(imageIds(0, 150)),
    // Confirms a response ending on a Drive page boundary resumes on the next page.
    async () => {
      const page = await readPage();
      assert.deepEqual(returnedIds(page), imageIds(150, 200));
      assert.ok(page.nextPageToken);
      assert.deepEqual(imageCursor.decodeCursor(page.nextPageToken, 100), { driveToken: "200", skip: 0 });
    },
  );
}

// Checks that a short final gallery page has no continuation cursor.
async function verifyShortFinalPage() {
  await withDriveFiles(30, new Set(),
    // Confirms all remaining files are returned when Drive runs out.
    async () => {
      const page = await readPage();
      assert.deepEqual(returnedIds(page), imageIds(0, 30));
      assert.equal(page.nextPageToken, null);
    },
  );
}

// Checks that the server caps work for a heavily optimized library.
async function verifyScanLimit() {
  await withDriveFiles(1000, new Set(imageIds(0, 1000)),
    // Confirms the caller can resume after the eighth Drive page.
    async (driveCallCount) => {
      const page = await readPage();
      assert.deepEqual(page.images, []);
      assert.equal(driveCallCount(), 8);
      assert.ok(page.nextPageToken);
      assert.deepEqual(imageCursor.decodeCursor(page.nextPageToken, 100), { driveToken: "800", skip: 0 });
    },
  );
}

// Checks that a smaller batch can be asked for, so the browser can top a short page up to exactly 50.
async function verifyTopUpBatch() {
  await withDriveFiles(200, new Set(imageIds(0, 10)),
    // Asks for 7 images after a page that came back short, and resumes right after them.
    async () => {
      const page = await imageService.listImagePage("gallery-user", "test-token", null, 7);
      assert.deepEqual(returnedIds(page), imageIds(10, 17));
      assert.ok(page.nextPageToken);
      assert.deepEqual(imageCursor.decodeCursor(page.nextPageToken, 100), { driveToken: null, skip: 17 });
    },
  );
}

// Checks that many mid-page cursors preserve eligibility and ordering without duplicates.
async function verifyNoGapsOrRepeats() {
  const ids = imageIds(0, 437);
  const optimized = new Set(ids.filter(
    // Spreads the optimized files across every provider page.
    (_id, index) => index % 3 === 0,
  ));
  await withDriveFiles(ids.length, optimized,
    // Compares a complete gallery walkthrough with the original eligible list.
    async () => {
      const pages = await readAllPages();
      const eligible = ids.filter(
        // Keeps the provider's original order when constructing the expected results.
        (id) => !optimized.has(id),
      );
      assert.deepEqual(pages.ids, eligible);
      assert.equal(new Set(pages.ids).size, pages.ids.length);
    },
  );
}

// Checks that invalid tokens fail decoding and valid mid-page cursors round-trip.
function verifyCursorDecoding() {
  const cursor = { driveToken: "abc", skip: 7 };
  const encoded = imageCursor.encodeCursor(cursor);
  const unsupportedVersion = Buffer.from(JSON.stringify({ v: 2, d: "abc", s: 7 })).toString("base64url");

  assert.equal(imageCursor.decodeCursor("not-base64!", 100), null);
  assert.equal(imageCursor.decodeCursor(`${encoded}=`, 100), null);
  assert.equal(imageCursor.decodeCursor(imageCursor.encodeCursor({ driveToken: null, skip: -1 }), 100), null);
  assert.equal(imageCursor.decodeCursor(imageCursor.encodeCursor({ driveToken: null, skip: 100 }), 100), null);
  assert.equal(imageCursor.decodeCursor(imageCursor.encodeCursor({ driveToken: "", skip: 0 }), 100), null);
  assert.equal(imageCursor.decodeCursor(unsupportedVersion, 100), null);
  assert.equal(imageCursor.decodeCursor("A".repeat(5000), 100), null);
  assert.deepEqual(imageCursor.decodeCursor(encoded, 100), cursor);
}

test("walks 250 unoptimized files in batches of 50", verifyUnoptimizedListing);
test("fills a batch after five optimized files", verifyPartiallyOptimizedListing);
test("scans past the first 150 optimized files", verifyScanningPastOptimizedPages);
test("returns a short final batch with no cursor", verifyShortFinalPage);
test("stops after eight Drive calls and returns a continuation cursor", verifyScanLimit);
test("does not skip or repeat eligible files across pages", verifyNoGapsOrRepeats);
test("returns a smaller top-up batch when asked for one", verifyTopUpBatch);
test("validates the version, encoding, length and position of cursors", verifyCursorDecoding);
