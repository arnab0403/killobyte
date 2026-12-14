import driveRequest = require("../shared/drive-request");
import mongodb = require("mongodb");
import queueRepository = require("../optimization/job-queue.repository");
import compressionService = require("./image-compression.service");
import type { Request, Response } from "express";
import sharedFolderTrial = require("../shared/shared-folder-trial");
import sharedFoldersService = require("../shared-folders/shared-folders.service");
import type { JobImage, JobSource } from "../optimization/optimization.types";

const maxImagesPerRequest = 20;
// Drive IDs use only these characters, which also keeps them safe inside Drive search queries.
const driveFileIdPattern = /^[\w-]+$/;
const maxImagesPerJob = 1000;

// Returns the requested IDs without repeats, or null when the request body is not acceptable.
function readImageIds(body: unknown) {
  const imageIds = typeof body === "object" && body !== null && "imageIds" in body ? body.imageIds : null;
  if (!Array.isArray(imageIds) || imageIds.length === 0 || imageIds.length > maxImagesPerRequest) return null;
  // Rejects anything that is not shaped like a Drive file ID.
  if (!imageIds.every((id): id is string => typeof id === "string" && driveFileIdPattern.test(id))) return null;
  return [...new Set(imageIds)];
}

// Validates a bounded selection and keeps one display name per Drive file.
function readJobImages(body: unknown): JobImage[] | null {
  if (typeof body !== "object" || body === null || !("images" in body)) return null;
  const { images } = body;
  if (!Array.isArray(images) || images.length === 0 || images.length > maxImagesPerJob) return null;

  const uniqueImages = new Map<string, JobImage>();
  for (const image of images as unknown[]) {
    if (typeof image !== "object" || image === null || !("id" in image) || !("name" in image)) return null;
    const { id, name } = image;
    if (typeof id !== "string" || id.length > 200 || !driveFileIdPattern.test(id) || typeof name !== "string") return null;
    uniqueImages.set(id, { id, name: name.slice(0, 256) || id });
  }
  return [...uniqueImages.values()];
}

// Reads where the job's originals come from. Shared-folder jobs are accepted only while that trial is on;
// returns null for anything else.
function readJobSource(body: unknown): JobSource | null {
  const source = typeof body === "object" && body !== null && "source" in body ? body.source : undefined;
  if (source === undefined || source === "drive") return "drive";
  if (source === "shared-folder" && sharedFolderTrial.isSharedFolderTrialEnabled()) return "shared-folder";
  return null;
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

    const connection = await driveRequest.requireDriveConnection(request, response);
    const userId = request.authUser?.id;
    if (!connection || !userId) return;

    if (!connection.canUpload) {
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
      response.json(await compressionService.compressImages(connection.refreshToken, imageIds, userId));
    } catch (error) {
      if (driveRequest.isDriveAuthorizationError(error)) {
        await driveRequest.sendDriveError(request, response, error, connection.refreshToken);
      } else if (error instanceof mongodb.MongoServerError && error.code === 11000) {
        response.status(409).json({ error: "CompressionRunning", message: "A compression job is already running." });
      } else {
        console.error("The optimization request could not be completed.");
        response.status(503).json({ error: "OptimizationUnavailable", message: "The job could not be completed. You can retry safely." });
      }
    } finally {
      busyUserIds.delete(userId);
    }
  }

  // Persists a whole selection and hands its ID back before the worker starts compression. Shared-folder
  // selections must all be in the user's own index.
  async function startJob(request: Request, response: Response) {
    if (request.get("origin") !== webOrigin) {
      response.sendStatus(403);
      return;
    }
    const connection = await driveRequest.requireDriveConnection(request, response);
    const userId = request.authUser?.id;
    if (!connection || !userId) return;
    if (!connection.canUpload) {
      response.status(403).json({ error: "DriveUploadNotAllowed", message: "Reconnect Google Drive and allow Killobyte to save files." });
      return;
    }
    const requestedImages = readJobImages(request.body);
    const source = readJobSource(request.body);
    if (!requestedImages || !source) {
      response.status(400).json({ error: "InvalidRequest", message: `Select between 1 and ${maxImagesPerJob} images to compress.` });
      return;
    }

    try {
      const images = source === "shared-folder"
        ? await sharedFoldersService.resolveSharedJobImages(userId, requestedImages.map((image) => image.id))
        : requestedImages;
      if (!images) {
        response.status(404).json({ error: "ImagesNotShared", message: "Some images are no longer in your shared folders. Refresh and try again." });
        return;
      }
      const jobId = await queueRepository.enqueueJob(userId, request.sessionID, images, source);
      response.status(202).json({ jobId });
    } catch {
      response.status(503).json({ error: "OptimizationUnavailable", message: "The job could not be started. Try again." });
    }
  }

  return { compressImages, startJob };
}

// The factory stays the default export for the routes; readJobSource is exposed for tests.
export = Object.assign(createCompressionController, { readJobSource });
