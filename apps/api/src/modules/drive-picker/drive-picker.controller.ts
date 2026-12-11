import driveRequest = require("../shared/drive-request");
import pickerService = require("./drive-picker.service");
import type { Request, Response } from "express";

// The review screen sends large selections in batches of this size.
const maxIdsPerRequest = 100;
// Drive IDs use only these characters.
const driveFileIdPattern = /^[\w-]+$/;

// Returns the picked IDs without repeats, or null when the request body is not acceptable.
function readPickedIds(body: unknown) {
  const ids = typeof body === "object" && body !== null && "ids" in body ? body.ids : null;
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > maxIdsPerRequest) return null;
  const isDriveId = (id: unknown): id is string =>
    typeof id === "string" && id.length <= 200 && driveFileIdPattern.test(id);
  if (!ids.every(isDriveId)) return null;
  return [...new Set(ids)];
}

// Builds the trial handlers, which accept changing requests only from the web app.
function createDrivePickerController({ webOrigin }: { webOrigin: string }) {
  // Hands the browser a short-lived token for opening the Google Picker.
  async function getPickerToken(request: Request, response: Response) {
    const connection = await driveRequest.requireDriveConnection(request, response);
    if (!connection || !request.authUser) return;

    try {
      response.json(await pickerService.createPickerSession(request.authUser.id, connection.refreshToken));
    } catch (error) {
      await driveRequest.sendDriveError(request, response, error, connection.refreshToken);
    }
  }

  // Checks the files the user picked and says which can be optimized.
  async function describePickedImages(request: Request, response: Response) {
    if (request.get("origin") !== webOrigin) {
      response.sendStatus(403);
      return;
    }
    const connection = await driveRequest.requireDriveConnection(request, response);
    if (!connection || !request.authUser) return;

    const ids = readPickedIds(request.body);
    if (!ids) {
      response.status(400).json({
        error: "InvalidRequest",
        message: `Send ids as a list of 1 to ${maxIdsPerRequest} Drive file IDs.`,
      });
      return;
    }

    try {
      const images = await pickerService.describePickedImages(request.authUser.id, connection.refreshToken, ids);
      response.json({ images });
    } catch (error) {
      await driveRequest.sendDriveError(request, response, error, connection.refreshToken);
    }
  }

  return { getPickerToken, describePickedImages };
}

export = { createDrivePickerController, readPickedIds, maxIdsPerRequest };
