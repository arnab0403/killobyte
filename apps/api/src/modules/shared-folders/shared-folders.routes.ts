import express = require("express");
import authSession = require("../auth/auth.session");
import sharedFolderTrial = require("../shared/shared-folder-trial");
import sharedFoldersController = require("./shared-folders.controller");
import type { NextFunction, Request, Response } from "express";

// Hides every shared-folder endpoint unless the trial is switched on.
function requireTrialEnabled(_request: Request, response: Response, next: NextFunction) {
  if (!sharedFolderTrial.isSharedFolderTrialEnabled()) {
    response.sendStatus(404);
    return;
  }
  next();
}

// Maps each shared-folder trial URL to its controller handler.
function createSharedFoldersRouter() {
  const router = express.Router();
  const controller = sharedFoldersController.createSharedFoldersController({ webOrigin: authSession.readWebUrl().origin });

  router.use(requireTrialEnabled);
  router.get("/status", controller.getStatus);
  router.get("/images", controller.listImages);
  router.get("/ready-images", controller.listReadyImages);
  router.post("/refresh", controller.refresh);
  router.get("/thumbnails/:fileId", controller.getThumbnail);

  return router;
}

export = createSharedFoldersRouter;
