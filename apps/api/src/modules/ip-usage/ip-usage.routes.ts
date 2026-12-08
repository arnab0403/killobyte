import express = require("express");
import controller = require("./ip-usage.controller");

// Maps the visitor and free-allowance endpoints to their handlers.
function createIpUsageRouter() {
  const router = express.Router();
  router.post("/visitors", controller.recordVisitor);
  router.get("/visitors/count", controller.getUniqueVisitorCount);
  router.get("/free-usage", controller.getFreeUsage);
  return router;
}

export = createIpUsageRouter;
