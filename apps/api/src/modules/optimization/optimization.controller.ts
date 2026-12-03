import optimizationService = require("./optimization.service");
import type { Request, Response } from "express";

// Returns only the authenticated user's recent optimization jobs.
async function listJobs(request: Request, response: Response) {
  const userId = request.session.user?.id;
  if (!userId) {
    response.status(401).json({ error: "NotSignedIn", message: "Sign in to continue." });
    return;
  }

  try {
    const jobs = await optimizationService.listRecentJobs(userId);
    response.json({ jobs });
  } catch (error) {
    console.error("Could not load jobs:", error instanceof Error ? error.message : "Unknown error");
    response.status(503).json({ error: "JobsUnavailable", message: "Your job history could not be loaded." });
  }
}

export = { listJobs };
