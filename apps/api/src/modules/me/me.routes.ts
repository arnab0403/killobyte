import express = require("express");
import meController = require("./me.controller");

// Mounts the current-account endpoint behind the shared session middleware.
function createMeRouter() {
  const router = express.Router();
  router.get("/", meController.getAccount);
  return router;
}

export = createMeRouter;
