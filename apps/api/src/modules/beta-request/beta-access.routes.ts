import express = require("express");
import adminSecret = require("../auth/admin-secret");
import betaAccessController = require("./beta-access.controller");

// Maps the admin dashboard's beta actions, which need the shared admin secret.
function createBetaAccessRouter() {
  const router = express.Router();
  router.use(adminSecret.requireAdminSecret);
  router.post("/:userId/access", betaAccessController.grantAccess);
  return router;
}

export = createBetaAccessRouter;
