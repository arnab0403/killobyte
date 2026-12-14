import express = require("express");
import authMiddleware = require("../auth/auth.middleware");
import compressionRules = require("./compression.rules");
import createCompressionController = require("./compression.controller");
import type { CompressionCapacity } from "./compression.types";

type CompressionRouterOptions = { secret: string; capacity: CompressionCapacity };

// Maps the compression URL to its handlers, checking the secret and capacity before reading the image.
function createCompressionRouter({ secret, capacity }: CompressionRouterOptions) {
  const router = express.Router();
  const controller = createCompressionController(capacity);
  // Reads the image bytes straight from the request body, refusing anything over the size limit.
  const readImageBody = express.raw({
    type: compressionRules.compressibleMimeTypes,
    limit: compressionRules.maxOriginalBytes,
  });

  router.post(
    "/compress",
    authMiddleware.createSecretCheck(secret),
    controller.reserveSlot,
    readImageBody,
    controller.compressImage,
  );
  router.use(controller.handleUploadError);

  return router;
}

export = createCompressionRouter;
