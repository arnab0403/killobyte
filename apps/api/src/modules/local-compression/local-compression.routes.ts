import express = require("express");
import authSession = require("../auth/auth.session");
import compressionRules = require("../image-compression/image-compression.rules");
import createLocalCompressionController = require("./local-compression.controller");

// Maps the sign-in-free compression URL to its controller handlers.
function createLocalCompressionRouter() {
  const router = express.Router();
  const controller = createLocalCompressionController({ webOrigin: authSession.readWebUrl().origin });
  // Reads the image bytes straight from the request body.
  const readImageBody = express.raw({
    type: compressionRules.compressibleMimeTypes,
    limit: compressionRules.maxOriginalBytes,
  });

  router.post("/", controller.reserveUploadSlot, readImageBody, controller.compressImage);
  router.use(controller.handleUploadError);

  return router;
}

export = createLocalCompressionRouter;
