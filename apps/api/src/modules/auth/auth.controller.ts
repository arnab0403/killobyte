import util = require("node:util");
import authService = require("./auth.service");
import type { CookieOptions, Request, Response } from "express";
import type { Session } from "express-session";
import type { AuthUser, GoogleSignInAttempt } from "./auth.types";

type AuthControllerOptions = {
  webOrigin: string;
  redirectUri: string;
  sessionCookieName: string;
  sessionCookieOptions: CookieOptions;
};

declare module "express-session" {
  interface SessionData {
    googleSignIn?: GoogleSignInAttempt;
    user?: AuthUser;
  }
}

// Lets an HTTP handler wait for the session store before redirecting the browser.
function saveSession(session: Session) {
  return util.promisify(session.save.bind(session))();
}

// Connects Express requests and responses to the Google sign-in service.
function createAuthController({
  webOrigin,
  redirectUri,
  sessionCookieName,
  sessionCookieOptions,
}: AuthControllerOptions) {
  const connectUrl = new URL("/connect", webOrigin).href;

  // Stores the pending sign-in before the browser leaves for Google.
  async function startGoogleSignIn(request: Request, response: Response) {
    try {
      const { url, attempt } = await authService.beginGoogleSignIn(redirectUri);
      request.session.googleSignIn = attempt;
      await saveSession(request.session);
      response.redirect(url);
    } catch {
      response.redirect(`${connectUrl}?login=unavailable`);
    }
  }

  // Handles Google's callback and signs the browser in after the service verifies the account.
  async function finishGoogleSignIn(request: Request, response: Response) {
    const { code, state, error } = request.query;
    const attempt = request.session.googleSignIn;

    if (!authService.matchesSignInAttempt(attempt, state)) {
      response.redirect(`${connectUrl}?login=failed`);
      return;
    }

    try {
      // Consume the attempt before exchanging the code so a later callback cannot reuse it.
      delete request.session.googleSignIn;
      await saveSession(request.session);
      if (error || typeof code !== "string" || !code) {
        response.redirect(`${connectUrl}?login=failed`);
        return;
      }

      const user = await authService.completeGoogleSignIn(redirectUri, code, attempt);
      // Give the signed-in browser a new session ID so the pre-login cookie cannot act as the user.
      await util.promisify(request.session.regenerate.bind(request.session))();
      request.session.user = user;
      await saveSession(request.session);
      response.redirect(connectUrl);
    } catch {
      response.redirect(`${connectUrl}?login=failed`);
    }
  }

  // Returns the account associated with this browser's session cookie.
  function getSession(request: Request, response: Response) {
    response.json({ user: request.session.user ?? null });
  }

  // Accepts sign-out from Killobyte and removes both the server session and browser cookie.
  async function signOut(request: Request, response: Response) {
    if (request.get("origin") !== webOrigin) {
      response.sendStatus(403);
      return;
    }

    await util.promisify(request.session.destroy.bind(request.session))();
    response.clearCookie(sessionCookieName, sessionCookieOptions).sendStatus(204);
  }

  return { startGoogleSignIn, finishGoogleSignIn, getSession, signOut };
}

export = createAuthController;
