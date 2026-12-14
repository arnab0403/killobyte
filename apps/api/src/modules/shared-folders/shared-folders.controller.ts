import driveRequest = require("../shared/drive-request");
import sharedFoldersService = require("./shared-folders.service");
import type { Request, Response } from "express";

// Drive IDs use only these characters; anything else cannot be a shared image.
const driveFileIdPattern = /^[\w-]{1,200}$/;
// Far beyond the 5,000-image discovery limit, so any larger number is a malformed request.
const maxPageNumber = 1000;

// Reads the requested page number, defaulting to the first page, or null when it is not a sensible number.
function readPageNumber(page: unknown) {
  if (page === undefined || page === "") return 1;
  if (typeof page !== "string" || !/^\d+$/.test(page)) return null;
  const pageNumber = Number(page);
  return pageNumber >= 1 && pageNumber <= maxPageNumber ? pageNumber : null;
}

// Answers a failed service-account request without exposing Google's error details.
function sendSharedFolderError(response: Response, error: unknown) {
  console.error(`Shared-folder request failed (Google status ${driveRequest.readErrorStatus(error) ?? "none"}).`);
  response.status(502).json({ error: "DriveRequestFailed", message: "Google Drive could not be reached. Try again." });
}

// Builds the shared-folder trial handlers, which accept changing requests only from the web app.
function createSharedFoldersController({ webOrigin }: { webOrigin: string }) {
  // Tells the page where to share, how many images are known, and whether copies can be saved.
  async function getStatus(request: Request, response: Response) {
    if (!request.authUser) return;
    try {
      response.json(await sharedFoldersService.describeSharedFolderStatus(request.authUser.id));
    } catch {
      response.status(503).json({ error: "AccountUnavailable", message: "Your shared folders could not be loaded." });
    }
  }

  // Lists one page of the images this user shared with Killobyte.
  async function listImages(request: Request, response: Response) {
    if (!request.authUser) return;
    const page = readPageNumber(request.query.page);
    if (page === null) {
      response.status(400).json({ error: "InvalidPage", message: "Send page as a number from 1 to 1000." });
      return;
    }
    try {
      response.json(await sharedFoldersService.listSharedImagePage(request.authUser.id, page));
    } catch {
      response.status(503).json({ error: "AccountUnavailable", message: "Your shared images could not be loaded." });
    }
  }

  // Lists every ready image (up to one job) so "Select all" covers all pages, not just the visible one.
  async function listReadyImages(request: Request, response: Response) {
    if (!request.authUser) return;
    try {
      response.json(await sharedFoldersService.listReadySharedImages(request.authUser.id));
    } catch {
      response.status(503).json({ error: "AccountUnavailable", message: "Your shared images could not be loaded." });
    }
  }

  // Looks again at what this user shared, for the Refresh button and newly shared folders.
  async function refresh(request: Request, response: Response) {
    if (request.get("origin") !== webOrigin) {
      response.sendStatus(403);
      return;
    }
    if (!request.authUser) return;
    try {
      const summary = await sharedFoldersService.refreshSharedImages(request.authUser.id, request.authUser.email);
      if (!summary) {
        response.status(409).json({ error: "RefreshRunning", message: "Your shared folders are already being checked." });
        return;
      }
      response.json(summary);
    } catch (error) {
      sendSharedFolderError(response, error);
    }
  }

  // Streams a small preview of one of this user's shared images; any other file ID gets a 404.
  async function getThumbnail(request: Request, response: Response) {
    if (!request.authUser) return;
    const { fileId } = request.params;
    if (typeof fileId !== "string" || !driveFileIdPattern.test(fileId)) {
      response.sendStatus(404);
      return;
    }
    try {
      const thumbnail = await sharedFoldersService.readOwnedThumbnail(request.authUser.id, fileId);
      if (!thumbnail || !thumbnail.contentType.startsWith("image/")) {
        response.sendStatus(404);
        return;
      }
      response.set({
        "Content-Type": thumbnail.contentType,
        // Lets the browser reuse the preview while paging back and forth, without sharing it between accounts.
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      });
      response.send(thumbnail.bytes);
    } catch (error) {
      sendSharedFolderError(response, error);
    }
  }

  return { getStatus, listImages, listReadyImages, refresh, getThumbnail };
}

export = { createSharedFoldersController, readPageNumber };
