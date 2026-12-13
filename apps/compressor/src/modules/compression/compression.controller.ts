import compressionService = require("./compression.service");
import type { NextFunction, Request, Response } from "express";
import type { CompressionCapacity } from "./compression.types";

// Request IDs come from the API; only short, plain IDs are echoed back and logged.
const requestIdPattern = /^[\w-]{1,64}$/;

// Sends a failure in the JSON shape the API reads.
function sendFailure(response: Response, status: number, error: string, message: string) {
  response.status(status).json({ error, message });
}

// Returns the caller's request ID when it is safe to log, so API and compressor logs can be matched.
function readRequestId(request: Request) {
  const requestId = request.get("x-request-id") ?? "";
  return requestIdPattern.test(requestId) ? requestId : "none";
}

// Builds the handlers that compress one uploaded image per request without storing anything.
function createCompressionController(capacity: CompressionCapacity) {
  // Turns a request away before its image is read when every compression slot is busy.
  function reserveSlot(request: Request, response: Response, next: NextFunction) {
    const release = capacity.tryReserve();
    if (!release) {
      response.set("Retry-After", "2");
      sendFailure(response, 503, "CompressorBusy", "Every compression slot is busy. Retry shortly.");
      return;
    }
    // Frees the slot whether the request finishes, fails or is abandoned by the API.
    response.once("close", release);
    response.set("X-Request-Id", readRequestId(request));
    next();
  }

  // Compresses the uploaded image and returns the JPEG bytes with their sizes in headers.
  async function compressImage(request: Request, response: Response) {
    // The body stays unread when the upload declares an unsupported Content-Type.
    if (!Buffer.isBuffer(request.body) || request.body.length === 0) {
      sendFailure(response, 400, "InvalidRequest", "Send one JPEG, PNG, WebP or TIFF image with its Content-Type.");
      return;
    }

    const startedAt = Date.now();
    const outcome = await compressionService.compressImage(request.body);
    const requestId = readRequestId(request);
    if (!outcome.success) {
      console.log(`[${requestId}] refused: ${outcome.error} (${request.body.length} bytes)`);
      sendFailure(response, 422, outcome.error, outcome.message);
      return;
    }

    console.log(`[${requestId}] ${outcome.originalBytes} -> ${outcome.outputBytes} bytes in ${Date.now() - startedAt} ms`);
    response.set({
      "Content-Type": "image/jpeg",
      "X-Original-Bytes": String(outcome.originalBytes),
      "X-Output-Bytes": String(outcome.outputBytes),
    });
    response.send(outcome.bytes);
  }

  // Explains uploads that could not be read, such as images over the size limit.
  function handleUploadError(error: unknown, _request: Request, response: Response, next: NextFunction) {
    const errorType = typeof error === "object" && error !== null && "type" in error ? error.type : null;
    if (errorType === "entity.too.large") {
      sendFailure(response, 413, "ImageTooLarge", "This image is larger than 50 MB.");
      return;
    }
    // The API gave up on the upload, so there is nobody left to answer.
    if (errorType === "request.aborted") return;
    next(error);
  }

  return { reserveSlot, compressImage, handleUploadError };
}

export = createCompressionController;
