import express = require("express");
import optimizationController = require("./optimization.controller");

// Mounts the private job-history endpoint for the workspace.
function createOptimizationRouter() {
  const router = express.Router();
  router.get("/", optimizationController.listJobs);
  router.get("/:jobId", optimizationController.getJob);
  return router;
}

export = createOptimizationRouter;
