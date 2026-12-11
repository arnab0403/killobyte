import express = require("express");
import authSession = require("../auth/auth.session");
import driveFileTrial = require("../shared/drive-file-trial");
import pickerController = require("./drive-picker.controller");
import type { NextFunction, Request, Response } from "express";

// Hides every trial endpoint unless the drive.file trial is switched on.
function requireTrialEnabled(_request: Request, response: Response, next: NextFunction) {
  if (!driveFileTrial.isDriveFileTrialEnabled()) {
    response.sendStatus(404);
    return;
  }
  next();
}

// Maps each Google Picker trial URL to its controller handler.
function createDrivePickerRouter() {
  const router = express.Router();
  const controller = pickerController.createDrivePickerController({ webOrigin: authSession.readWebUrl().origin });

  router.use(requireTrialEnabled);
  router.get("/token", controller.getPickerToken);
  router.post("/images", express.json({ limit: "32kb" }), controller.describePickedImages);

  return router;
}

export = createDrivePickerRouter;
