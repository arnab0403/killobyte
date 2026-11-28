import sharp = require("sharp");

const jpegQuality = 80;

// Re-encodes an image as a smaller JPEG. Camera metadata is not carried over.
function compressToJpeg(original: Buffer) {
  return (
    sharp(original)
      // Applies the camera's orientation so the copy is not shown sideways.
      .rotate()
      // JPEG has no transparency, so transparent areas become white.
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: jpegQuality, mozjpeg: true })
      .toBuffer()
  );
}

export = { compressToJpeg };
