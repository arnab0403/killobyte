import crypto = require("node:crypto");
import type { NextFunction, Request, Response } from "express";

// Hashes both secrets to the same length, which timingSafeEqual requires.
function digest(value: string) {
  return crypto.createHash("sha256").update(value).digest();
}

// Reads the secret from "Authorization: Bearer <secret>", or an empty string when it is missing.
function readBearerSecret(request: Request) {
  const header = request.get("authorization") ?? "";
  return header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";
}

// Builds the check that lets only the Killobyte API use the compressor, even from inside the tunnel.
function createSecretCheck(expectedSecret: string) {
  const expectedDigest = digest(expectedSecret);

  // Refuses the request before its image is read when the shared secret is missing or wrong.
  return function requireCompressorSecret(request: Request, response: Response, next: NextFunction) {
    const presentedSecret = readBearerSecret(request);
    // Compares in constant time, so response timing does not reveal how much of a guess was right.
    if (!presentedSecret || !crypto.timingSafeEqual(digest(presentedSecret), expectedDigest)) {
      response.status(401).json({ error: "Unauthorized", message: "A valid compressor secret is required." });
      return;
    }
    next();
  };
}

export = { createSecretCheck };
