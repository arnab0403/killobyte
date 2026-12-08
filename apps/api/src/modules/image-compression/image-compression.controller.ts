import driveRequest = require("../shared/drive-request");
import mongodb = require("mongodb");
import queueRepository = require("../optimization/job-queue.repository");
import compressionService = require("./image-compression.service");
import clientIp = require("../ip-usage/client-ip");
import ipUsageService = require("../ip-usage/ip-usage.service");
import type { Request, Response } from "express";
import type { JobImage } from "../optimization/optimization.types";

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

// Builds the handler that accepts compression requests from the web app only.
function createCompressionController({ webOrigin }: { webOrigin: string }) {
  // Remembers who has a job running, so one user cannot create duplicate copies in parallel.
  const busyUserIds = new Set<string>();

  // Rejects a free selection that would exceed the remaining allowance for its IP.
  async function requireAvailableImages(request: Request, response: Response, imageCount: number) {
    const ip = clientIp.readClientIp(request);
    if (!ip) {
      response.status(503).json({ error: "ClientIpUnavailable", message: "The visitor address could not be determined." });
      return null;
    }
    const allowance = await ipUsageService.readCompressionAllowance(ip, request.authUser?.plan === "premium");
    if (allowance.plan === "free" && imageCount > allowance.remaining) {
      response.status(402).json({
        error: "FreeQuotaExceeded",
        message: allowance.remaining === 0
          ? ipUsageService.quotaMessage
          : `Only ${allowance.remaining} free image ${allowance.remaining === 1 ? "compression remains" : "compressions remain"} for this IP address. Select fewer images or choose a premium plan.`,
        remaining: allowance.remaining,
      });
      return null;
    }
    return ip;
  }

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

    let ip: string | null;
    try {
      ip = await requireAvailableImages(request, response, imageIds.length);
    } catch {
      response.status(503).json({ error: "UsageUnavailable", message: "The free allowance could not be checked." });
      return;
    }
    if (!ip) return;

    if (busyUserIds.has(userId)) {
      response.status(409).json({ error: "CompressionRunning", message: "A compression job is already running." });
      return;
    }

    busyUserIds.add(userId);
    try {
      response.json(await compressionService.compressImages(connection.refreshToken, imageIds, userId, ip, request.authUser?.plan === "premium"));
    } catch (error) {
      if (error instanceof ipUsageService.FreeQuotaExceededError) {
        response.status(402).json({ error: "FreeQuotaExceeded", message: error.message });
      } else if (driveRequest.isDriveAuthorizationError(error)) {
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

  // Persists a whole selection and hands its ID back before the worker starts compression.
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
    const images = readJobImages(request.body);
    if (!images) {
      response.status(400).json({ error: "InvalidRequest", message: `Select between 1 and ${maxImagesPerJob} images to compress.` });
      return;
    }

    let ip: string | null;
    try {
      ip = await requireAvailableImages(request, response, images.length);
    } catch {
      response.status(503).json({ error: "UsageUnavailable", message: "The free allowance could not be checked." });
      return;
    }
    if (!ip) return;

    try {
      const jobId = await queueRepository.enqueueJob(userId, request.sessionID, images, ip);
      response.status(202).json({ jobId });
    } catch {
      response.status(503).json({ error: "OptimizationUnavailable", message: "The job could not be started. Try again." });
    }
  }

  return { compressImages, startJob };
}

export = createCompressionController;
