import express = require("express");
import authSession = require("../auth/auth.session");
import createBetaRequestController = require("./beta-request.controller");

// Maps the beta sign-up URLs to their handlers: ask for a code, then verify it.
function createBetaRequestRouter() {
  const router = express.Router();
  const controller = createBetaRequestController({ webOrigin: authSession.readWebUrl().origin });

  router.use(controller.requireWebsiteOrigin, express.json({ limit: "4kb" }));
  router.post("/requests", controller.startRequest);
  router.post("/requests/verify", controller.verifyRequest);
  router.use(controller.handleBodyError);

  return router;
}

export = createBetaRequestRouter;
