import crypto = require("node:crypto");
import type { CompressorOutcome, RemoteCompressionResult, RemoteCompressorSettings } from "./compressor.types";

const defaultRetryAfterMs = 1000;
const maxRetryAfterMs = 10_000;

// Reads the compressor's Retry-After seconds, kept within a sensible range.
function readRetryAfterMs(response: Response) {
  const seconds = Number(response.headers.get("retry-after"));
  if (!Number.isFinite(seconds) || seconds < 0) return defaultRetryAfterMs;
  return Math.min(seconds * 1000, maxRetryAfterMs);
}

// Reads the user-facing message from a refusal, falling back when the body is not the expected JSON.
async function readRejectionMessage(response: Response) {
  try {
    const body = (await response.json()) as { message?: unknown };
    if (typeof body.message === "string" && body.message) return body.message;
  } catch {
    // Falls through to the generic message below.
  }
  return "This image could not be compressed.";
}

// Turns the compressor's HTTP answer into an outcome: copy, final refusal, or try again later.
async function readOutcome(response: Response, requestId: string): Promise<CompressorOutcome> {
  if (response.ok) return { status: "compressed", bytes: Buffer.from(await response.arrayBuffer()) };

  // 413 and 422 describe the image itself, so retrying cannot help.
  if (response.status === 413 || response.status === 422) {
    return { status: "rejected", message: await readRejectionMessage(response) };
  }
  if (response.status === 503) return { status: "unavailable", reason: "busy" };

  // 400 and 401 mean the API and compressor disagree (a bug or a wrong secret), not that the image is bad.
  // Reporting them as unavailable keeps the image from being marked failed while the setup is fixed.
  console.error(`Compressor request ${requestId} failed with status ${response.status}.`);
  return { status: "unavailable", reason: "offline" };
}

// Sends one image to the home compressor over the tunnel and reports what happened.
async function requestCompression(
  settings: RemoteCompressorSettings,
  original: Buffer,
  contentType: string,
): Promise<RemoteCompressionResult> {
  const requestId = crypto.randomUUID();
  try {
    const response = await fetch(new URL("/v1/compress", settings.url), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${settings.secret}`,
        "Content-Type": contentType,
        "X-Request-Id": requestId,
      },
      // Uploaded and downloaded Buffers use a regular ArrayBuffer, so the bytes are sent without a copy.
      body: original as Uint8Array<ArrayBuffer>,
      signal: AbortSignal.timeout(settings.timeoutMs),
      redirect: "error", // Keeps the shared secret on the configured compressor address.
    });
    return { outcome: await readOutcome(response, requestId), retryAfterMs: readRetryAfterMs(response) };
  } catch (error) {
    // Connection refused, tunnel down, or timeout: the compressor is unreachable, not the image's fault.
    const reason = error instanceof Error && error.name === "TimeoutError" ? "timed out" : "could not be reached";
    console.error(`Compressor request ${requestId} ${reason}.`);
    return { outcome: { status: "unavailable", reason: "offline" }, retryAfterMs: defaultRetryAfterMs };
  }
}

export = { requestCompression };
