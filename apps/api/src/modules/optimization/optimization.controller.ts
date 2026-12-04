import optimizationService = require("./optimization.service");
import type { Request, Response } from "express";

// Returns only the authenticated user's recent optimization jobs.
async function listJobs(request: Request, response: Response) {
  const userId = request.authUser?.id;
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

// Returns the current state of one job without exposing other accounts' jobs.
async function getJob(request: Request, response: Response) {
  const userId = request.authUser?.id;
  if (!userId) {
    response.status(401).json({ error: "NotSignedIn", message: "Sign in to continue." });
    return;
  }

  const { jobId } = request.params;
  if (typeof jobId !== "string" || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(jobId)) {
    response.status(404).json({ error: "JobNotFound", message: "This compression job could not be found." });
    return;
  }

  try {
    const job = await optimizationService.readJob(userId, jobId);
    if (!job) {
      response.status(404).json({ error: "JobNotFound", message: "This compression job could not be found." });
      return;
    }
    response.json({ job });
  } catch {
    response.status(503).json({ error: "JobsUnavailable", message: "Live compression progress is temporarily unavailable." });
  }
}

export = { listJobs, getJob };
