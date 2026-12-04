import express = require("express");
import authSession = require("../auth/auth.session");
import createCompressionController = require("./image-compression.controller");

// Maps each compression URL to its controller handler.
function createImageCompressionRouter() {
  const router = express.Router();
  const compressionController = createCompressionController({ webOrigin: authSession.readWebUrl().origin });

  router.post("/", express.json({ limit: "10kb" }), compressionController.compressImages);
  router.post("/jobs", express.json({ limit: "2mb" }), compressionController.startJob);

  return router;
}

export = createImageCompressionRouter;
