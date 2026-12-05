import driveRequest = require("../shared/drive-request");
import imageCursor = require("./image.cursor");
import imageService = require("./image.service");
import type { Request, Response } from "express";
import type { ImageCursor } from "./image.cursor";

// Checks the gallery cursor before reading the next batch of eligible images.
async function listImages(request: Request, response: Response) {
  const connection = await driveRequest.requireDriveConnection(request, response);
  if (!connection || !request.authUser) return;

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
    const page = await imageService.listImagePage(request.authUser.id, connection.refreshToken, startCursor);
    response.json(page);
  } catch (error) {
    await driveRequest.sendDriveError(request, response, error, connection.refreshToken);
  }
}

export = { listImages };
