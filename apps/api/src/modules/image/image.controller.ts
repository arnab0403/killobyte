import driveRequest = require("../shared/drive-request");
import imageService = require("./image.service");
import type { Request, Response } from "express";

// Returns one page of image details from the signed-in user's Drive.
async function listImages(request: Request, response: Response) {
  const driveAccess = driveRequest.requireDriveAccess(request, response);
  if (!driveAccess) return;

  const { pageToken } = request.query;

  try {
    const page = await imageService.listImagePage(
      driveAccess.accessToken,
      typeof pageToken === "string" && pageToken ? pageToken : undefined,
    );
    response.json(page);
  } catch (error) {
    driveRequest.sendDriveError(request, response, error);
  }
}

export = { listImages };
