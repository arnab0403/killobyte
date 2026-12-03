import type { Request, Response } from "express";

// Tells the client that the user has to grant Drive access again.
function sendDriveNotConnected(response: Response) {
  response.status(401).json({
    error: "DriveNotConnected",
    message: "Connect Google Drive to continue.",
  });
}

// Returns usable Drive access, or answers the request explaining why there is none.
function requireDriveAccess(request: Pick<Request, "session" | "headers" | "authUser">, response: Response) {
  const { driveAccess } = request.session;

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

  if (!driveAccess || driveAccess.expiresAt <= Date.now()) {
    console.warn(
      driveAccess
        ? "Drive request refused: the Drive access token expired."
        : "Drive request refused: signed in, but Drive permission was not granted.",
    );
    sendDriveNotConnected(response);
    return null;
  }

  return driveAccess;
}

// Reads the HTTP status Google attached to a failed request.
function readErrorStatus(error: unknown) {
  return typeof error === "object" && error !== null && "status" in error ? error.status : undefined;
}

// Answers a failed Google request without exposing its details to the client.
function sendDriveError(request: Request, response: Response, error: unknown) {
  // Logs only the status and message because the full Google error includes the access token.
  const reason = error instanceof Error ? error.message : "Unknown error";
  console.error(`Drive request failed (Google status ${readErrorStatus(error) ?? "none"}): ${reason}`);

  // Google rejects the token after, for example, the user revokes access.
  if (readErrorStatus(error) === 401) {
    delete request.session.driveAccess;
    sendDriveNotConnected(response);
    return;
  }

  response.status(502).json({
    error: "DriveRequestFailed",
    message: "The Google Drive request could not be completed.",
  });
}

export = { requireDriveAccess, readErrorStatus, sendDriveError };
