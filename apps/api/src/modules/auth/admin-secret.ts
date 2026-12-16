import crypto = require("node:crypto");
import process = require("node:process");
import type { NextFunction, Request, Response } from "express";

const minimumSecretLength = 32;

// Hashes both secrets to the same length, which timingSafeEqual requires.
function digest(value: string) {
  return crypto.createHash("sha256").update(value).digest();
}

// Admits only the admin dashboard's server, and refuses everyone while no strong secret is configured.
function requireAdminSecret(request: Request, response: Response, next: NextFunction) {
  response.set("Cache-Control", "no-store");
  const expectedSecret = process.env.ADMIN_API_SECRET?.trim() ?? "";
  if (expectedSecret.length < minimumSecretLength) {
    response.status(503).json({ error: "AdminApiDisabled", message: "ADMIN_API_SECRET is not set on the API." });
    return;
  }
  const header = request.get("authorization") ?? "";
  const presentedSecret = header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";
  if (!crypto.timingSafeEqual(digest(presentedSecret), digest(expectedSecret))) {
    response.status(401).json({ error: "Unauthorized", message: "A valid admin secret is required." });
    return;
  }
  next();
}

export = { requireAdminSecret };
