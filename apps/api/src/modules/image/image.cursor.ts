declare namespace imageCursor {
  // Remembers where the gallery stopped within a Drive page.
  export type ImageCursor = {
    driveToken: string | null;
    skip: number;
  };
}

const cursorVersion = 1;
const maxEncodedLength = 4096;

// Packs the Drive page token and offset into the browser's opaque pageToken.
function encodeCursor(cursor: imageCursor.ImageCursor): string {
  return Buffer.from(JSON.stringify({ v: cursorVersion, d: cursor.driveToken, s: cursor.skip })).toString("base64url");
}

// Rejects malformed cursors before the caller makes a Drive request.
function decodeCursor(token: string, drivePageSize: number): imageCursor.ImageCursor | null {
  if (!token || token.length > maxEncodedLength) return null;

  try {
    const json = Buffer.from(token, "base64url").toString("utf8");
    // Node's decoder accepts other alphabets and whitespace, so require a canonical encoding.
    if (Buffer.from(json).toString("base64url") !== token) return null;

    const { v, d, s } = JSON.parse(json) as { v?: unknown; d?: unknown; s?: unknown };
    if (v !== cursorVersion || (d !== null && (typeof d !== "string" || d.length === 0))) return null;
    if (typeof s !== "number" || !Number.isInteger(s) || s < 0 || s >= drivePageSize) return null;
    return { driveToken: d, skip: s };
  } catch {
    return null;
  }
}

const imageCursor = { encodeCursor, decodeCursor };

export = imageCursor;
