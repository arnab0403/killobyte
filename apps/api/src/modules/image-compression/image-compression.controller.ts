import driveRequest = require("../shared/drive-request");
import compressionService = require("./image-compression.service");
import type { Request, Response } from "express";

const maxImagesPerRequest = 20;
// Drive IDs use only these characters, which also keeps them safe inside Drive search queries.
const driveFileIdPattern = /^[\w-]+$/;

// Returns the requested IDs without repeats, or null when the request body is not acceptable.
function readImageIds(body: unknown) {
  const imageIds = typeof body === "object" && body !== null && "imageIds" in body ? body.imageIds : null;
  if (!Array.isArray(imageIds) || imageIds.length === 0 || imageIds.length > maxImagesPerRequest) return null;
  // Rejects anything that is not shaped like a Drive file ID.
  if (!imageIds.every((id): id is string => typeof id === "string" && driveFileIdPattern.test(id))) return null;
  return [...new Set(imageIds)];
}

// Builds the handler that accepts compression requests from the web app only.
function createCompressionController({ webOrigin }: { webOrigin: string }) {
  // Remembers who has a job running, so one user cannot create duplicate copies in parallel.
  const busyUserIds = new Set<string>();

  // Compresses the chosen Drive images and saves the copies to the user's Drive.
  async function compressImages(request: Request, response: Response) {
    // Stops other websites from creating files in the user's Drive.
    if (request.get("origin") !== webOrigin) {
      response.sendStatus(403);
      return;
    }

    const driveAccess = driveRequest.requireDriveAccess(request, response);
    const userId = request.session.user?.id;
    if (!driveAccess || !userId) return;

    if (!driveAccess.canUpload) {
      response.status(403).json({
        error: "DriveUploadNotAllowed",
        message: "Reconnect Google Drive and allow Killobyte to save files.",
      });
      return;
    }

    const imageIds = readImageIds(request.body);
    if (!imageIds) {
      response.status(400).json({
        error: "InvalidRequest",
        message: `Send imageIds as a list of 1 to ${maxImagesPerRequest} Drive file IDs.`,
      });
      return;
    }

    if (busyUserIds.has(userId)) {
      response.status(409).json({ error: "CompressionRunning", message: "A compression job is already running." });
      return;
    }

    busyUserIds.add(userId);
    try {
      response.json(await compressionService.compressImages(driveAccess.accessToken, imageIds, userId));
    } catch (error) {
      if (driveRequest.readErrorStatus(error) === 401) {
        driveRequest.sendDriveError(request, response, error);
      } else {
        console.error("Optimization request failed:", error instanceof Error ? error.message : "Unknown error");
        response.status(503).json({ error: "OptimizationUnavailable", message: "The job could not be completed. You can retry safely." });
      }
    } finally {
      busyUserIds.delete(userId);
    }
  }

  return { compressImages };
}

export = createCompressionController;
