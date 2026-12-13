// Signals that the compressor could not take the image right now, so the job should wait instead of failing it.
class CompressorUnavailableError extends Error {
  readonly reason: "busy" | "offline";

  // Records why the compressor could not be used, which decides how long the job waits.
  constructor(reason: "busy" | "offline") {
    super(reason === "busy" ? "The compressor is busy." : "The compressor is offline.");
    this.name = "CompressorUnavailableError";
    this.reason = reason;
  }
}

export = CompressorUnavailableError;
