import express = require("express");
import imageController = require("./image.controller");

// Maps each image URL to its controller handler.
function createImageRouter() {
  const router = express.Router();

  router.get("/", imageController.listImages);

  return router;
}

export = createImageRouter;
