import process = require("node:process");
import express = require("express");
import authSession = require("./auth.session");
import createAuthController = require("./auth.controller");

// Maps each auth URL to its controller handler.
function createAuthRouter() {
  const router = express.Router();
  const webUrl = authSession.readWebUrl();
  const redirectUri = process.env.GOOGLE_REDIRECT_URI || new URL("/api/auth/google/callback", webUrl).href;
  const authController = createAuthController({
    webOrigin: webUrl.origin,
    redirectUri,
    sessionCookieName: authSession.sessionCookieName,
    sessionCookieOptions: authSession.readSessionCookieOptions(),
  });

  router.get("/google", authController.startGoogleSignIn);
  router.get("/google/drive", authController.startDriveConnect);
  router.get("/google/callback", authController.finishGoogleSignIn);
  router.get("/session", authController.getSession);
  router.post("/drive/disconnect", authController.disconnectDrive);
  router.post("/logout", authController.signOut);

  return router;
}

export = createAuthRouter;
