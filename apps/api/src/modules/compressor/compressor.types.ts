// How to reach the home compressor over the tunnel.
export type RemoteCompressorSettings = { mode: "remote"; url: URL; secret: string; timeoutMs: number };

// Where images are compressed: in this process with sharp, or on the home compressor.
export type CompressorSettings = { mode: "local" } | RemoteCompressorSettings;

// The result of asking for one compressed image, whichever compressor did the work.
export type CompressorOutcome =
  // A smaller JPEG copy.
  | { status: "compressed"; bytes: Buffer }
  // The image itself cannot be compressed; retrying will not help.
  | { status: "rejected"; message: string }
  // The compressor could not do the work right now; the image is fine and can be retried later.
  | { status: "unavailable"; reason: "busy" | "offline" };

// What the remote compressor said, plus how long it asked us to wait when it was busy.
export type RemoteCompressionResult = { outcome: CompressorOutcome; retryAfterMs: number };
