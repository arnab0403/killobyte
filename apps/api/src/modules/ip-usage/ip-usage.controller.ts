import clientIp = require("./client-ip");
import ipUsageService = require("./ip-usage.service");
import type { Request, Response } from "express";

// Records one website visitor, regardless of sign-in or compression.
async function recordVisitor(request: Request, response: Response) {
  const ip = clientIp.readClientIp(request);
  if (!ip) {
    response.status(503).json({ error: "ClientIpUnavailable", message: "The visitor address could not be determined." });
    return;
  }
  try {
    await ipUsageService.recordVisitor(ip, request.authUser?.id);
    response.sendStatus(204);
  } catch {
    response.status(503).json({ error: "VisitorTrackingUnavailable", message: "The visit could not be recorded." });
  }
}

// Returns the current visitor's free allowance without revealing their IP address.
async function getFreeUsage(request: Request, response: Response) {
  const ip = clientIp.readClientIp(request);
  if (!ip) {
    response.status(503).json({ error: "ClientIpUnavailable", message: "The visitor address could not be determined." });
    return;
  }
  try {
    response.json(await ipUsageService.readCompressionAllowance(ip, request.authUser?.plan === "premium"));
  } catch {
    response.status(503).json({ error: "UsageUnavailable", message: "The free allowance could not be loaded." });
  }
}

// Reports the aggregate number of unique visitor IP records.
async function getUniqueVisitorCount(_request: Request, response: Response) {
  try {
    response.json({ uniqueIpCount: await ipUsageService.countUniqueVisitors() });
  } catch {
    response.status(503).json({ error: "VisitorCountUnavailable", message: "The visitor count could not be loaded." });
  }
}

export = { recordVisitor, getFreeUsage, getUniqueVisitorCount };
