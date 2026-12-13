import sharp = require("sharp");
import compressionRules = require("./compression.rules");

// Each image is seen only once, so caching decoded images would only hold memory.
sharp.cache(false);

const sharpOptions = { limitInputPixels: compressionRules.maxInputPixels };

// Reads the real format and size from the file's contents, because the declared type cannot be trusted.
async function readImageInfo(original: Buffer) {
  const { format, width, height } = await sharp(original, sharpOptions).metadata();
  return { format, width: width ?? 0, height: height ?? 0 };
}

// Re-encodes an image as a smaller JPEG. Camera metadata is not carried over.
function compressToJpeg(original: Buffer) {
  return (
    sharp(original, sharpOptions)
      // Applies the camera's orientation so the copy is not shown sideways.
      .rotate()
      // JPEG has no transparency, so transparent areas become white.
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: compressionRules.jpegQuality, mozjpeg: true })
      .toBuffer()
  );
}

export = { readImageInfo, compressToJpeg };
