import driveCredentialService = require("../drive-credential/drive-credential.service");
import type { Request, Response } from "express";

const unauthorizedStatus = 401;

// Tells the client that the user has to grant Drive access again.
function sendDriveNotConnected(response: Response) {
  response.status(401).json({
    error: "DriveNotConnected",
    message: "Connect Google Drive to continue.",
  });
}

// Loads the signed-in user's Drive grant or explains why the request cannot proceed.
async function requireDriveConnection(request: Pick<Request, "headers" | "authUser">, response: Response) {
  if (!request.authUser) {
    // Separates a browser that sent no cookie from a cookie whose session no longer exists.
    const hasSessionCookie = request.headers.cookie?.includes("killobyte_session=");
    console.warn(
      hasSessionCookie
        ? "Drive request refused: the cookie has no signed-in session (Express restarted, or it expired)."
        : "Drive request refused: the browser sent no session cookie.",
    );
    response.status(401).json({ error: "NotSignedIn", message: "Sign in to continue." });
    return null;
  }

  try {
    const connection = await driveCredentialService.readDriveConnection(request.authUser.id);
    if (!connection) {
      console.warn("Drive request refused: signed in, but Drive is not connected.");
      sendDriveNotConnected(response);
    }
    return connection;
  } catch {
    response.status(503).json({ error: "AccountUnavailable", message: "Your account could not be loaded." });
    return null;
  }
}

// Reads the HTTP status Google attached to a failed request.
function readErrorStatus(error: unknown) {
  if (typeof error !== "object" || error === null) return undefined;
  const { status, response } = error as { status?: unknown; response?: { status?: unknown } };
  if (typeof status === "number") return status;
  return typeof response?.status === "number" ? response.status : undefined;
}

// Separates a rejected Google grant from temporary and per-file failures.
function isDriveAuthorizationError(error: unknown) {
  if (readErrorStatus(error) === unauthorizedStatus) return true;
  if (typeof error !== "object" || error === null) return false;
  const { response } = error as { response?: { data?: { error?: unknown } } };
  return response?.data?.error === "invalid_grant"
    || (error instanceof Error && error.message.includes("invalid_grant"));
}

// Clears a rejected grant and answers without exposing any Google request details.
async function sendDriveError(request: Request, response: Response, error: unknown, refreshToken: string) {
  if (isDriveAuthorizationError(error)) {
    if (request.authUser) {
      try {
        await driveCredentialService.forgetDriveConnection(request.authUser.id, refreshToken);
      } catch {
        console.warn("The rejected Drive credential could not be cleared.");
      }
    }
    sendDriveNotConnected(response);
    return;
  }

  console.error(`Drive request failed (Google status ${readErrorStatus(error) ?? "none"}).`);
  response.status(502).json({
    error: "DriveRequestFailed",
    message: "The Google Drive request could not be completed.",
  });
}

export = { requireDriveConnection, readErrorStatus, isDriveAuthorizationError, sendDriveError };
