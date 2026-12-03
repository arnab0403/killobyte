import express = require("express");
import optimizationController = require("./optimization.controller");

// Mounts the private job-history endpoint for the workspace.
function createOptimizationRouter() {
  const router = express.Router();
  router.get("/", optimizationController.listJobs);
  return router;
}

export = createOptimizationRouter;
