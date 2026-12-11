import assert = require("node:assert/strict");
import test = require("node:test");
import optimizationRepository = require("../src/modules/optimization/optimization.repository");
import pickerController = require("../src/modules/drive-picker/drive-picker.controller");
import pickerRepository = require("../src/modules/drive-picker/drive-picker.repository");
import pickerService = require("../src/modules/drive-picker/drive-picker.service");

const fiftyMegabytes = 50 * 1024 * 1024;

// Confirms each picked file gets the same eligibility the compression worker would apply.
function verifyClassification() {
  const none = new Set<string>();
  const jpeg = { mimeType: "image/jpeg", size: "1000" };
  assert.equal(pickerService.classifyPickedFile(jpeg, "a", none), "ready");
  assert.equal(pickerService.classifyPickedFile(jpeg, "a", new Set(["a"])), "already-optimized");
  assert.equal(pickerService.classifyPickedFile({ ...jpeg, appProperties: { sourceFileId: "x" } }, "a", none), "compressed-copy");
  assert.equal(pickerService.classifyPickedFile({ mimeType: "image/gif", size: "10" }, "a", none), "unsupported-type");
  assert.equal(pickerService.classifyPickedFile({ ...jpeg, size: String(fiftyMegabytes + 1) }, "a", none), "too-large");
}

// Confirms the request body must be a bounded list of Drive-shaped IDs, with repeats removed.
function verifyPickedIdValidation() {
  assert.deepEqual(pickerController.readPickedIds({ ids: ["abc", "abc", "d-e_f"] }), ["abc", "d-e_f"]);
  assert.equal(pickerController.readPickedIds({ ids: [] }), null);
  assert.equal(pickerController.readPickedIds({ ids: ["bad id"] }), null);
  assert.equal(pickerController.readPickedIds({ ids: "abc" }), null);
  assert.equal(pickerController.readPickedIds(null), null);
  const tooMany = Array.from({ length: pickerController.maxIdsPerRequest + 1 }, (_, index) => `id${index}`);
  assert.equal(pickerController.readPickedIds({ ids: tooMany }), null);
}

// Confirms bounded parallel lookups still return results in the order the user picked.
async function verifyConcurrencyKeepsOrder() {
  let inFlight = 0;
  let maxInFlight = 0;
  const results = await pickerService.mapWithConcurrency([5, 1, 4, 2, 3], 2, async (delay) => {
    inFlight += 1;
    maxInFlight = Math.max(maxInFlight, inFlight);
    await new Promise((resolve) => setTimeout(resolve, delay));
    inFlight -= 1;
    return delay * 10;
  });
  assert.deepEqual(results, [50, 10, 40, 20, 30]);
  assert.equal(maxInFlight, 2);
}

// Confirms a file Google hides from Killobyte is reported per file, while a rejected grant still stops the request.
async function verifyPerFileAccessErrors() {
  const originalFetch = pickerRepository.fetchPickedFile;
  const originalFind = optimizationRepository.findOptimizedFileIds;
  // Pretends "done" was optimized earlier.
  optimizationRepository.findOptimizedFileIds = async () => new Set(["done"]);
  // Returns a JPEG for known IDs and Google's "not found" for a file that was never picked.
  pickerRepository.fetchPickedFile = async (_token, fileId) => {
    if (fileId === "hidden") throw Object.assign(new Error("File not found"), { status: 404 });
    if (fileId === "revoked") throw Object.assign(new Error("invalid_grant"), { status: 400 });
    return { id: fileId, name: `${fileId}.jpg`, mimeType: "image/jpeg", size: "2000", thumbnailLink: "https://t/x=s220" };
  };
  try {
    const images = await pickerService.describePickedImages("user", "token", ["new", "done", "hidden"]);
    assert.deepEqual(images.map((image) => image.status), ["ready", "already-optimized", "not-accessible"]);
    assert.equal(images[0]!.thumbnailLink, "https://t/x=s400");
    await assert.rejects(pickerService.describePickedImages("user", "token", ["new", "revoked"]), /invalid_grant/);
  } finally {
    pickerRepository.fetchPickedFile = originalFetch;
    optimizationRepository.findOptimizedFileIds = originalFind;
  }
}

// Confirms a picked folder reports how many images inside it Killobyte can see, instead of "not supported".
async function verifyFolderContents() {
  const originalFetch = pickerRepository.fetchPickedFile;
  const originalCount = pickerRepository.countFolderImages;
  const originalFind = optimizationRepository.findOptimizedFileIds;
  optimizationRepository.findOptimizedFileIds = async () => new Set();
  // Returns a folder named Photos for any ID.
  pickerRepository.fetchPickedFile = async (_token, fileId) =>
    ({ id: fileId, name: "Photos", mimeType: "application/vnd.google-apps.folder" });
  // Pretends Google lists 12 images in the folder with more pages after them.
  pickerRepository.countFolderImages = async () => ({ imageCount: 12, hasMore: true });
  try {
    const [folder] = await pickerService.describePickedImages("user", "token", ["album"]);
    assert.equal(folder!.status, "folder");
    assert.deepEqual(folder!.folderContents, { imageCount: 12, hasMore: true });
  } finally {
    pickerRepository.fetchPickedFile = originalFetch;
    pickerRepository.countFolderImages = originalCount;
    optimizationRepository.findOptimizedFileIds = originalFind;
  }
}

test("picked files are classified with the worker's limits", verifyClassification);
test("picked folders report the images Killobyte can see inside", verifyFolderContents);
test("picked ID requests are validated and de-duplicated", verifyPickedIdValidation);
test("parallel lookups are bounded and keep their order", verifyConcurrencyKeepsOrder);
test("hidden files are reported per file and revoked grants stop the request", verifyPerFileAccessErrors);
