import driveRequest = require("../shared/drive-request");
import imageService = require("./image.service");
import type { Request, Response } from "express";

// Returns one Drive page filtered by the signed-in user's successful optimizations.
async function listImages(request: Request, response: Response) {
  const connection = await driveRequest.requireDriveConnection(request, response);
  if (!connection || !request.authUser) return;

  const { pageToken } = request.query;

  try {
    const page = await imageService.listImagePage(
      request.authUser.id,
      connection.refreshToken,
      typeof pageToken === "string" && pageToken ? pageToken : undefined,
    );
    response.json(page);
  } catch (error) {
    await driveRequest.sendDriveError(request, response, error, connection.refreshToken);
  }
}

export = { listImages };
