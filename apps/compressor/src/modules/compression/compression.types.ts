// Reasons an image is refused for good; the API records them as a failed image and does not retry.
export type CompressionRejection = "UnsupportedFormat" | "CorruptImage" | "ImageTooLarge" | "NotSmaller";

// Limits how many images are compressed at once; tryReserve returns null when every slot is taken.
export type CompressionCapacity = {
  limit: number;
  tryReserve: () => (() => void) | null;
  readActiveCount: () => number;
};

// The result of compressing one image.
export type CompressionOutcome =
  | { success: true; bytes: Buffer; originalBytes: number; outputBytes: number }
  | { success: false; error: CompressionRejection; message: string };
