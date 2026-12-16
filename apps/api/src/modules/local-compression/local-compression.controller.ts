import compressionService = require("./local-compression.service");
import clientIp = require("../ip-usage/client-ip");
import ipUsageService = require("../ip-usage/ip-usage.service");
import type { NextFunction, Request, Response } from "express";
import type { CompressorOutcome } from "../compressor/compressor.types";

// Bounds memory and CPU use, since anyone can call this without signing in.
const maxConcurrentUploads = 4;

// Sends a failure in the shape the web app reads.
function sendFailure(response: Response, status: number, error: string, message: string) {
  response.status(status).json({ error, message });
}

// Explains why no compressed image came back: the image itself, or a compressor that is busy or offline.
function sendCompressionFailure(response: Response, outcome: Exclude<CompressorOutcome, { status: "compressed" }>) {
  if (outcome.status === "rejected") {
    sendFailure(response, 422, "CompressionFailed", outcome.message);
  } else if (outcome.reason === "busy") {
    sendFailure(response, 503, "CompressorBusy", "The compressor is busy. Try again in a moment.");
  } else {
    sendFailure(response, 503, "CompressorUnavailable", "The compressor is offline right now. Try again in a few minutes.");
  }
}

// Builds the handlers that compress images uploaded from the web app without an account.
function createLocalCompressionController({ webOrigin }: { webOrigin: string }) {
  let activeUploadCount = 0;

  // Turns requests away before their image is read when they are not allowed or the server is full.
  function reserveUploadSlot(request: Request, response: Response, next: NextFunction) {
    response.set("Cache-Control", "no-store");

    // Stops other websites from using this server to compress their images.
    if (request.get("origin") !== webOrigin) {
      sendFailure(response, 403, "OriginNotAllowed", "Compression is only available from the Killobyte website.");
      return;
    }

    if (activeUploadCount >= maxConcurrentUploads) {
      sendFailure(response, 503, "CompressorBusy", "The compressor is busy. Try again in a moment.");
      return;
    }

    activeUploadCount += 1;
    // Frees the slot whether the request finishes, fails or is abandoned.
    response.once("close", () => {
      activeUploadCount -= 1;
    });
    next();
  }

  // Returns the compressed JPEG for the uploaded image without storing either one.
  async function compressImage(request: Request, response: Response) {
    // The body stays unread when the upload declares an unsupported type.
    if (!Buffer.isBuffer(request.body) || request.body.length === 0) {
      sendFailure(response, 400, "InvalidRequest", "Send one JPEG, PNG, WebP or TIFF image.");
      return;
    }
    const ip = clientIp.readClientIp(request);
    if (!ip) {
      sendFailure(response, 503, "ClientIpUnavailable", "The visitor address could not be determined.");
      return;
    }
    let reservation: Awaited<ReturnType<typeof ipUsageService.beginCompression>>;
    try {
      reservation = await ipUsageService.beginCompression(ip, request.authUser?.plan === "premium");
    } catch (error) {
      if (error instanceof ipUsageService.FreeQuotaExceededError) {
        sendFailure(response, 402, "FreeQuotaExceeded", error.message);
      } else {
        sendFailure(response, 503, "UsageUnavailable", "The free allowance could not be checked.");
      }
      return;
    }

    try {
      const outcome = await compressionService.compressUpload(request.body, request.get("content-type") ?? "");
      if (outcome.status !== "compressed") {
        // Gives the free slot back, because the visitor received no compressed image.
        await ipUsageService.cancelCompression(reservation);
        sendCompressionFailure(response, outcome);
        return;
      }
      await ipUsageService.completeCompression(reservation);
      await compressionService.recordCompressedUpload(request.authUser?.id, ip, request.body.length, outcome.bytes.length);
      response.type("image/jpeg").send(outcome.bytes);
    } catch {
      await ipUsageService.cancelCompression(reservation);
      sendFailure(response, 503, "CompressionUnavailable", "The compression could not be completed. Try again.");
    }
  }

  // Explains uploads that could not be read, such as images over the size limit.
  function handleUploadError(error: unknown, _request: Request, response: Response, next: NextFunction) {
    if (typeof error === "object" && error !== null && "type" in error && error.type === "entity.too.large") {
      sendFailure(response, 413, "ImageTooLarge", "This image is larger than 50 MB.");
      return;
    }

    next(error);
  }

  return { reserveUploadSlot, compressImage, handleUploadError };
}

export = createLocalCompressionController;
