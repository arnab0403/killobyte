# Task: Return exactly 50 not-yet-optimized Drive images per gallery page

You are working in the Killobyte monorepo at `f:\Work\killobyte-frontend`.
- Backend: `apps/api` (Express 5, TypeScript, CommonJS with `import x = require("...")` syntax, MongoDB, `googleapis`).
- Frontend: `apps/web` (Next.js).

Read `AGENTS.md` at the repo root first and follow every rule in it. The most important rules for this task:
- Add a short comment **directly above every function, handler, callback and helper** you create or change. The comment says *why the function exists*.
- Backend modules: HTTP parsing and validation in `*.controller.ts`, business rules in `*.service.ts`, Drive or database access in `*.repository.ts`.
- Frontend API calls stay in `apps/web/lib/api/`. Keep every frontend component file at or below 300 lines.
- Do **not** edit `apps/web/app/globals.css`.
- Do **not** stage or commit anything.
- Match the existing style: `import x = require("...")`, `export = { ... }`, two-space indentation, double quotes, semicolons.

Work through the steps **in order**. Run the listed checks after each step and fix every failure before continuing.

---

## 1. What exists today and what is wrong

`GET /api/images` (`apps/api/src/modules/image/`) works like this:
1. `image.repository.ts` → `fetchImagePage(refreshToken, pageSize, pageToken)` asks Google Drive for **20** images (`imagesPerPage = 20` in `image.service.ts`), largest first.
2. `image.service.ts` → `listImagePage(userId, refreshToken, pageToken)` removes images the user already optimized, using `optimizationRepository.findOptimizedFileIds(userId, ids)`.
3. It returns whatever is left, plus Google's `nextPageToken`.

**Problem:** if 5 of the 20 were already optimized, the user gets only 15. If all 20 were optimized, they get 0, and the frontend (`apps/web/lib/api/drive.ts`, `requestDriveImages`) has to fetch again. Page sizes are uneven and unpredictable.

**Goal:**
- Each response contains **exactly 50** images that are **not** already optimized, unless Drive has run out of images.
- When some images are filtered out, the backend keeps reading further Drive results until it has 50.
- "Load more" returns the **next** 50, with no image skipped and none repeated.

---

## 2. Why we can't just pass Google's `nextPageToken` through

Google's page token marks the *end of a whole Drive page*. Suppose the backend reads a Drive page of 100 images and needs only 12 of them to reach 50. If it returns Google's token for the next page, the remaining 88 images on that page are **lost forever**. If it returns the old token, the 12 images are **shown twice**.

Changing `pageSize` between calls to fit exactly isn't safe either. Google expects the other request parameters to stay the same when you pass a page token back.

**Solution: our own page token (a "cursor")** that remembers two things:
- `driveToken`: Google's token for the Drive page we were reading (`null` = the first Drive page)
- `skip`: how many entries at the start of that Drive page we have already scanned

The next request re-reads that same Drive page **with the same page size** and continues from position `skip`. The cursor is JSON encoded as `base64url`, so it's just an opaque string to the frontend. The frontend and the Next.js proxy keep calling it `pageToken` and need no changes.

---

## 3. Constants (all in `image.service.ts`)

```ts
// How many not-yet-optimized images the gallery receives per request.
const imagesPerResponse = 50;
// How many files we ask Drive for in one call. Never change it between calls, because a cursor's
// "skip" counts positions inside a Drive page of exactly this size.
const drivePageSize = 100;
// Stops one request from scanning a huge, mostly optimized Drive forever. When reached, we return
// what we have (maybe fewer than 50) together with a cursor, and the frontend asks again.
const maxDriveCallsPerResponse = 8;
```
Remove the old `imagesPerPage = 20`.

---

## Step 1: The cursor helper

Create `apps/api/src/modules/image/image.cursor.ts`:

```ts
// Where the gallery stopped inside the Drive listing, so the next request continues without gaps or repeats.
export type ImageCursor = {
  driveToken: string | null; // Google's token for the Drive page being read, null for the first page
  skip: number; // entries at the start of that Drive page that were already scanned
};

const cursorVersion = 1;
const maxEncodedLength = 4096;

// Turns a cursor into the opaque pageToken string the browser sends back.
function encodeCursor(cursor: ImageCursor): string { ... }

// Reads a pageToken from the browser. Returns null for anything we did not create,
// so the controller can answer 400 instead of crashing.
function decodeCursor(token: string, drivePageSize: number): ImageCursor | null { ... }

export = { encodeCursor, decodeCursor };
```

Rules:
- `encodeCursor` → `Buffer.from(JSON.stringify({ v: cursorVersion, d: cursor.driveToken, s: cursor.skip })).toString("base64url")`.
- `decodeCursor` must return `null` (never throw) when:
  - `token.length > maxEncodedLength`
  - it isn't valid base64url JSON (wrap `JSON.parse` in `try/catch`)
  - `v !== 1`
  - `d` is neither `null` nor a non-empty string
  - `s` isn't an integer, or `s < 0`, or `s >= drivePageSize`
- On success, return `{ driveToken: d, skip: s }`.

`image.types.ts`: no change. `DriveImagePage.nextPageToken` stays `string | null`, but now it holds an encoded cursor.

### Verification
`cd apps/api && npm run typecheck`

---

## Step 2: The filling loop in `image.service.ts`

Rewrite `listImagePage`. **Change the third parameter's type** from `string | undefined` to `ImageCursor | null`, because decoding now happens in the controller. Keep `resizeThumbnailLink` exactly as it is.

Split the work into small, named helpers so it stays readable:

```ts
// Converts one Drive file into the API shape, or null when Drive left out a required field.
function toDriveImage(file: DriveFile): DriveImage | null { ... }
```
`DriveFile` is the element type of `files` returned by `imageRepository.fetchImagePage`. Get it with
`type DriveFile = Awaited<ReturnType<typeof imageRepository.fetchImagePage>>["files"][number];`.
`toDriveImage` returns `null` if `id`, `name` or `mimeType` is missing; otherwise the same object the current code builds (including the resized thumbnail).

Main algorithm (follow it exactly):

```ts
// Collects exactly imagesPerResponse not-yet-optimized images, reading as many Drive pages as needed,
// and returns a cursor that points at the first image that was not scanned yet.
async function listImagePage(userId: string, refreshToken: string, startCursor: ImageCursor | null): Promise<DriveImagePage> {
  const images: DriveImage[] = [];
  let cursor: ImageCursor = startCursor ?? { driveToken: null, skip: 0 };

  for (let driveCalls = 0; driveCalls < maxDriveCallsPerResponse; driveCalls += 1) {
    const { files, nextPageToken } = await imageRepository.fetchImagePage(
      refreshToken, drivePageSize, cursor.driveToken ?? undefined,
    );

    // Only the part of this Drive page that has not been scanned yet.
    const unscannedFiles = files.slice(cursor.skip);
    const candidates = unscannedFiles.map(toDriveImage);
    const candidateIds = candidates.flatMap((image) => (image ? [image.id] : []));
    const optimizedFileIds = await optimizationRepository.findOptimizedFileIds(userId, candidateIds);

    for (let index = 0; index < candidates.length; index += 1) {
      const image = candidates[index];
      if (!image || optimizedFileIds.has(image.id)) continue;
      images.push(image);

      if (images.length === imagesPerResponse) {
        const positionInDrivePage = cursor.skip + index + 1;
        // Stopped in the middle of this Drive page: the next request re-reads it and skips what we scanned.
        if (positionInDrivePage < files.length) {
          return { images, nextPageToken: imageCursor.encodeCursor({ driveToken: cursor.driveToken, skip: positionInDrivePage }) };
        }
        // Stopped exactly at the end of this Drive page: continue from the next Drive page.
        return { images, nextPageToken: nextPageToken ? imageCursor.encodeCursor({ driveToken: nextPageToken, skip: 0 }) : null };
      }
    }

    // This Drive page is used up. If Drive has no more pages, the gallery has reached the end.
    if (!nextPageToken) return { images, nextPageToken: null };
    cursor = { driveToken: nextPageToken, skip: 0 };
  }

  // Safety limit reached: return what we found so far and let the browser ask for the rest.
  return { images, nextPageToken: imageCursor.encodeCursor(cursor) };
}
```

Important details:
- `findOptimizedFileIds` is called **once per Drive page**, never once per image.
- `drivePageSize` is passed on **every** Drive call. Never pass a different number.
- The check `positionInDrivePage < files.length` uses the length of the **whole** Drive page (`files`), not `unscannedFiles`.
- Images come back in Drive's order (largest first). Don't sort or shuffle.
- `image.repository.ts` needs **no changes**.

Update the comment above `listImagePage` and the module's other comments if they mention 20 or "one Drive page".

### Verification
`npm run typecheck`. The controller errors are fixed in Step 3.

---

## Step 3: Validate the token in `image.controller.ts`

```ts
const { pageToken } = request.query;
let startCursor: ImageCursor | null = null;
if (typeof pageToken === "string" && pageToken) {
  startCursor = imageCursor.decodeCursor(pageToken, imageService.drivePageSize);
  if (!startCursor) {
    response.status(400).json({ error: "InvalidPageToken", message: "Reload the gallery to continue browsing." });
    return;
  }
}
const page = await imageService.listImagePage(request.authUser.id, connection.refreshToken, startCursor);
```
- Export `drivePageSize` from `image.service.ts` (`export = { listImagePage, drivePageSize };`) so the controller and the cursor use the same number.
- Do the validation **before** the `try` block that calls Drive, but **after** `requireDriveConnection`.
- Keep the existing `catch` with `driveRequest.sendDriveError(...)` exactly as it is now (including its current arguments).

### Verification
`npm run typecheck` and `npm run build`. Both must pass.

---

## Step 4: Frontend checks (small)

The Next.js route `apps/web/app/api/drive/images/route.ts` already forwards `pageToken` unchanged. **No change there.**

`apps/web/lib/api/drive.ts` → `requestDriveImages` already keeps requesting while a page comes back empty and still has a `nextPageToken`. That's still needed for the safety-limit case (a response with 0 images and a cursor). Keep the logic and only update its comment to:
`// Follows pages until there are images to show or the list ends. The API usually fills each page with 50 images, but can return fewer when it hits its scan limit on a heavily optimized Drive.`

Add handling for the new `400 InvalidPageToken` response: it already falls into the `!response.ok` branch, which shows the backend's message. **No code change needed.** Just confirm by reading the code.

`apps/web/components/gallery/use-drive-images.ts` already appends pages and removes duplicate IDs (`appendPage`). **No change.**

Search the gallery components for a hard-coded `20` related to page size, for example in a loading skeleton or a "Load 20 more" label: `grep -rn "20" apps/web/components/gallery`. If a count refers to the page size, change it to `50`. Leave unrelated numbers (CSS sizes and so on) alone. If nothing refers to the page size, change nothing.

### Verification
From the repo root: `npm run lint` and `npm run build`.

---

## Step 5: Tests

### 5a. New file `apps/api/test/image-pagination.test.ts` (no MongoDB needed)
Use `node:test` and `node:assert/strict`, like `test/auth.token.test.ts`. Mock **both** dependencies with `test.mock.method`, and restore them in `finally`:
- `imageRepository.fetchImagePage` → a fake Drive over an array of files. Build the files with
  `Array.from({ length: total }, (_, i) => ({ id: `img-${i}`, name: `img-${i}.jpg`, mimeType: "image/jpeg", size: "1000", thumbnailLink: null }))`.
  The fake uses the page token as a string offset: the token `undefined` means offset 0. Return `files.slice(offset, offset + pageSize)`, and `nextPageToken = String(offset + pageSize)` when more files remain, otherwise `null`. **Assert inside the fake that `pageSize === 100` on every call.**
- `optimizationRepository.findOptimizedFileIds` → `async (_userId, ids) => new Set(ids.filter((id) => optimized.has(id)))`, where `optimized` is a `Set<string>` defined per test.

Helper inside the test file:
```ts
// Walks every page the way the gallery does and returns all image IDs in order.
async function readAllPages() { ...decode each nextPageToken with imageCursor.decodeCursor(token, 100) and pass it back... }
```

Test cases:
1. **Nothing optimized, 250 files:** the first page has 50 images, `img-0` … `img-49`. Walking all pages returns `img-0` … `img-249` in order, each exactly once. The last page has `nextPageToken === null`.
2. **5 of the first 50 optimized** (`img-0` … `img-4`): the first page has exactly 50 images, `img-5` … `img-54`, with none of the optimized IDs.
3. **First 150 optimized, 300 files:** the first page is `img-150` … `img-199`.
4. **Fewer than 50 left:** 30 files, none optimized → 30 images and `nextPageToken === null`.
5. **Safety limit:** 1000 files, all optimized → 0 images and a non-null `nextPageToken`. The fake Drive was called exactly 8 times.
6. **No gaps, no repeats (main property):** 437 files, every 3rd file optimized (`i % 3 === 0`). `readAllPages()` returns exactly the non-optimized IDs in their original order, with no duplicates.
7. **Cursor decoding:** `decodeCursor` returns `null` for `"not-base64!"`, for a valid cursor with `s: -1`, for one with `s: 100` (with page size 100), for one with `v: 2`, and for a 5000-character string. `decodeCursor(encodeCursor({ driveToken: "abc", skip: 7 }), 100)` returns `{ driveToken: "abc", skip: 7 }`.

Add to `apps/api/package.json` scripts: `"test:image-pagination": "tsx test/image-pagination.test.ts"`.

### 5b. Update `apps/api/test/optimization.integration.test.ts`
The existing test (around lines 120–155) mocks `fetchImagePage` and calls `listImagePage("google-one", "test-token", undefined)` and `listImagePage(..., "copies")`, then expects Google's raw tokens such as `"copies"` back. That no longer matches the new behaviour.
- Change the third argument from `undefined` to `null`.
- Change its fake Drive so tokens end: `undefined` → `{ files: [source, failed], nextPageToken: "copies" }`, and `"copies"` → `{ files: [copy], nextPageToken: null }`.
- Because the service now keeps reading until 50 or the end, **one** call reads both pages. Rewrite the assertions to make one call per user and check only the `images` array and `nextPageToken === null`:
  - `google-one`: the images that were **not** optimized for google-one (based on the existing fixtures, that is `failed` only).
  - `google-two`: every image whose ID isn't optimized for google-two (read the fixtures above line 120 to work out which: optimized results are stored per user).
- Remove the separate `"copies"` call.
- Keep the purpose of the test: optimization results are filtered **per user**.

### Verification
In `apps/api`:
```
npm run typecheck
npm run build
npm run test:image-pagination
npm run test:integration      # needs MongoDB (TEST_MONGODB_URI or local 27017). If unavailable, say so in your report.
```
From the repo root: `npm run lint` and `npm run build`.

---

## Final checks
- `grep -n "imagesPerPage" -r apps/api/src`: no results.
- `grep -n "drivePageSize" apps/api/src/modules/image/image.service.ts`: it's passed on the single `fetchImagePage` call.
- Every new or changed function has a purpose comment directly above it.
- `git status` shows only: `image.cursor.ts` (new), `image.service.ts`, `image.controller.ts`, `apps/web/lib/api/drive.ts` (comment only), the two test files, `apps/api/package.json`, and possibly one gallery component if it had a hard-coded `20`. Everything stays unstaged.

## Report to the user
1. The changed files and a one-line summary of each.
2. The output of every verification command, pass or fail. If something couldn't run, say why.
3. The known limitation: if the user adds or deletes Drive images **between** two "Load more" clicks, Drive's ordering can shift and one image may be skipped or shown twice. The frontend already removes duplicates; a skipped image appears after a gallery reload.
