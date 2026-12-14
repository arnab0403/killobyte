import driveRequest = require("../shared/drive-request");
import imageCursor = require("./image.cursor");
import imageService = require("./image.service");
import type { Request, Response } from "express";
import type { ImageCursor } from "./image.cursor";

// Reads the optional "limit" query value: a whole number from 1 to 50, or the full 50 when it is absent.
// Returns null when it is present but not a valid number.
function readImageLimit(limit: unknown) {
  if (limit === undefined || limit === "") return imageService.imagesPerResponse;
  if (typeof limit !== "string" || !/^\d+$/.test(limit)) return null;
  const value = Number(limit);
  return value >= 1 && value <= imageService.imagesPerResponse ? value : null;
}

// Checks the gallery cursor and requested batch size before reading the next batch of eligible images.
async function listImages(request: Request, response: Response) {
  const connection = await driveRequest.requireDriveConnection(request, response);
  if (!connection || !request.authUser) return;

  const imageLimit = readImageLimit(request.query.limit);
  if (imageLimit === null) {
    response.status(400).json({ error: "InvalidLimit", message: "Reload the gallery to continue browsing." });
    return;
  }

  const { pageToken } = request.query;
  let startCursor: ImageCursor | null = null;
  if (pageToken !== undefined && pageToken !== "") {
    startCursor = typeof pageToken === "string"
      ? imageCursor.decodeCursor(pageToken, imageService.drivePageSize)
      : null;
    if (!startCursor) {
      response.status(400).json({ error: "InvalidPageToken", message: "Reload the gallery to continue browsing." });
      return;
    }
  }

  try {
    const page = await imageService.listImagePage(request.authUser.id, connection.refreshToken, startCursor, imageLimit);
    response.json(page);
  } catch (error) {
    await driveRequest.sendDriveError(request, response, error, connection.refreshToken);
  }
}

export = { listImages };
