import betaAccessService = require("./beta-access.service");
import type { Request, Response } from "express";
import type { GrantAccessOutcome } from "./beta-request.types";

const userIdPattern = /^[a-f\d]{24}$/;

const failures: Record<Exclude<GrantAccessOutcome["status"], "granted">, { httpStatus: number; error: string; message: string }> = {
  "not-found": { httpStatus: 404, error: "BetaUserNotFound", message: "This beta request no longer exists." },
  "not-verified": { httpStatus: 409, error: "NotVerified", message: "This person has not verified their email address yet." },
  "already-granted": { httpStatus: 409, error: "AlreadyGranted", message: "This person already has access, so no new email was sent." },
  "in-progress": { httpStatus: 409, error: "InProgress", message: "The email is already being sent. Refresh in a moment." },
  "email-failed": { httpStatus: 502, error: "EmailFailed", message: "The email could not be sent, so access was not given. Try again." },
};

// Gives one verified beta user access and reports what happened to the dashboard.
async function grantAccess(request: Request, response: Response) {
  const userId = request.params.userId;
  if (typeof userId !== "string" || !userIdPattern.test(userId)) {
    response.status(400).json({ error: "InvalidRequest", message: "That beta request ID is not valid." });
    return;
  }
  try {
    const outcome = await betaAccessService.grantAccess(userId);
    if (outcome.status === "granted") {
      response.json({ status: "granted" });
      return;
    }
    const { httpStatus, error, message } = failures[outcome.status];
    response.status(httpStatus).json({ error, message });
  } catch (error) {
    console.error("Giving beta access failed:", error instanceof Error ? error.message : "Unknown error");
    response.status(503).json({ error: "BetaUnavailable", message: "The request could not be completed. Check its status before trying again." });
  }
}

export = { grantAccess };
