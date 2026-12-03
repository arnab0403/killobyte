import meService = require("./me.service");
import type { Request, Response } from "express";

// Returns only the signed-in user's profile, Drive status, and usage totals.
async function getAccount(request: Request, response: Response) {
  const userId = request.session.user?.id;
  if (!userId) {
    response.status(401).json({ error: "NotSignedIn", message: "Sign in to continue." });
    return;
  }

  try {
    const account = await meService.readAccount(userId, request.session.driveAccess);
    if (!account) {
      response.status(404).json({ error: "UserNotFound", message: "Sign in again to restore your account." });
      return;
    }
    response.json(account);
  } catch (error) {
    console.error("Could not load account:", error instanceof Error ? error.message : "Unknown error");
    response.status(503).json({ error: "AccountUnavailable", message: "Your account could not be loaded." });
  }
}

export = { getAccount };
