import crypto = require("node:crypto");
import process = require("node:process");
import express = require("express");
import session = require("express-session");
import createAuthController = require("./auth.controller");

const sessionCookieName = "killobyte_session";

// Sets up the session middleware and maps each auth URL to its controller handler.
function createAuthRouter() {
  const router = express.Router();
  const webUrl = new URL(process.env.WEB_ORIGIN || "http://localhost:3000");
  const redirectUri = process.env.GOOGLE_REDIRECT_URI || new URL("/api/auth/google/callback", webUrl).href;
  const secure = webUrl.protocol === "https:";
  // SameSite Lax allows the browser to send the session cookie on Google's top-level redirect.
  const sessionCookieOptions = { httpOnly: true, sameSite: "lax" as const, secure, path: "/" };
  const authController = createAuthController({
    webOrigin: webUrl.origin,
    redirectUri,
    sessionCookieName,
    sessionCookieOptions,
  });

  // Keeps personalized responses and OAuth callback URLs out of caches and referrers.
  router.use((_request, response, next) => {
    response.set({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
    next();
  });

  router.use(session({
    name: sessionCookieName,
    secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex"),
    resave: false,
    saveUninitialized: false,
    proxy: secure,
    cookie: { ...sessionCookieOptions, maxAge: 8 * 60 * 60_000 },
  }));

  router.get("/google", authController.startGoogleSignIn);
  router.get("/google/callback", authController.finishGoogleSignIn);
  router.get("/session", authController.getSession);
  router.post("/logout", authController.signOut);

  return router;
}

export = createAuthRouter;
