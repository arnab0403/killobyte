import util = require("node:util");
import authService = require("./auth.service");
import authToken = require("./auth.token");
import driveCredentialService = require("../drive-credential/drive-credential.service");
import sharedFolderTrial = require("../shared/shared-folder-trial");
import type { CookieOptions, Request, Response } from "express";
import type { Session } from "express-session";
import type { AuthUser, DriveAccessMode, GoogleSignInAttempt } from "./auth.types";

type AuthControllerOptions = {
  webOrigin: string;
  redirectUri: string;
  sessionCookieName: string;
  sessionCookieOptions: CookieOptions;
};

declare module "express-session" {
  interface SessionData {
    googleSignIn?: GoogleSignInAttempt;
    user?: Pick<AuthUser, "id">;
  }
}

// Lets an HTTP handler wait for the session store before redirecting the browser.
function saveSession(session: Session) {
  return util.promisify(session.save.bind(session))();
}

// Maps a cancelled Drive request to the dashboard's actionable message.
function describeDriveCallbackError(error: unknown) {
  return error === "access_denied" ? "declined" : "failed";
}

// Gives the dashboard a specific reason when Google did not grant Drive access.
function describeDriveFailure(callbackError: unknown) {
  const message = callbackError instanceof Error ? callbackError.message : "";
  if (message === "DriveAccountMismatch") return "account-mismatch";
  if (message === "DriveGrantMissing") return "declined";
  return "failed";
}

// Reads which Drive permission the connect link asks for. Per-file access exists only while the shared-folder
// trial is on, because that flow saves compressed copies with it.
function readRequestedDriveAccess(access: unknown): DriveAccessMode | null {
  if (access === undefined || access === "full") return "full";
  if (access === "file" && sharedFolderTrial.isSharedFolderTrialEnabled()) return "file";
  return null;
}

// Connects Express requests and responses to the Google sign-in service.
function createAuthController({
  webOrigin,
  redirectUri,
  sessionCookieName,
  sessionCookieOptions,
}: AuthControllerOptions) {
  const connectUrl = new URL("/connect", webOrigin).href;
  const dashboardUrl = new URL("/dashboard", webOrigin).href;
  const galleryUrl = new URL("/gallery", webOrigin).href;
  const sharedFoldersUrl = new URL("/gallery/shared", webOrigin).href;

  // Picks where a successful Drive connection lands: the interrupted job, the shared-folder page for a
  // per-file connection, or the gallery.
  function chooseDriveDestination(attempt: GoogleSignInAttempt) {
    if (attempt.returnJobId) return new URL(`/compressor/running/${attempt.returnJobId}`, webOrigin).href;
    if (attempt.driveAccess === "file") return sharedFoldersUrl;
    return galleryUrl;
  }

  // Stores the pending sign-in before the browser leaves for Google.
  async function redirectToGoogle(
    request: Request,
    response: Response,
    includeDrive: boolean,
    driveAccess: DriveAccessMode = "full",
  ) {
    try {
      const { url, attempt } = await authService.beginGoogleSignIn(redirectUri, includeDrive, { driveAccess });
      if (includeDrive && request.authUser) {
        attempt.expectedUserId = request.authUser.id;
        const { jobId } = request.query;
        if (typeof jobId === "string" && /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(jobId)) {
          attempt.returnJobId = jobId;
        }
      }
      request.session.googleSignIn = attempt;
      await saveSession(request.session);
      response.redirect(url);
    } catch {
      response.redirect(`${connectUrl}?login=unavailable`);
    }
  }

  // Starts a sign-in that asks only for the user's identity.
  async function startGoogleSignIn(request: Request, response: Response) {
    await redirectToGoogle(request, response, false);
  }

  // Starts a sign-in that also asks permission to view Drive images and save compressed copies.
  // `?access=file` asks only for per-file access, and exists only while the shared-folder trial is switched on.
  async function startDriveConnect(request: Request, response: Response) {
    if (!request.authUser) {
      response.redirect(connectUrl);
      return;
    }
    const driveAccess = readRequestedDriveAccess(request.query.access);
    if (!driveAccess) {
      response.sendStatus(404);
      return;
    }
    await redirectToGoogle(request, response, true, driveAccess);
  }

  // Continues a new sign-in to Drive consent for the same Google account without another app click.
  async function continueToDriveConsent(request: Request, response: Response, user: AuthUser) {
    const { url, attempt } = await authService.beginGoogleSignIn(redirectUri, true, { loginHint: user.email });
    attempt.expectedUserId = user.id;
    request.session.googleSignIn = attempt;
    await saveSession(request.session);
    response.redirect(url);
  }

  // Sends a new user to Drive consent when needed, falling back to their signed-in dashboard on failure.
  async function redirectAfterIdentitySignIn(request: Request, response: Response, user: AuthUser) {
    try {
      if (await authService.needsDriveConnection(user.id)) {
        await continueToDriveConsent(request, response, user);
        return;
      }
    } catch {
      console.warn("Could not start the Drive permission step after sign-in.");
    }
    response.redirect(dashboardUrl);
  }

  // Handles Google's callback, then sends new sign-ins to Drive consent when needed.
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
        response.redirect(attempt.expectedUserId
          ? `${dashboardUrl}?drive=${describeDriveCallbackError(error)}`
          : `${connectUrl}?login=failed`);
        return;
      }

      const { user, driveConnected } = await authService.completeGoogleSignIn(redirectUri, code, attempt);
      // Give the signed-in browser a new session ID so the pre-login cookie cannot act as the user.
      await util.promisify(request.session.regenerate.bind(request.session))();
      request.session.user = { id: user.id };
      await saveSession(request.session);
      response.cookie(authToken.authCookieName, authToken.issueUserToken(user.id, request.sessionID), {
        ...sessionCookieOptions,
        maxAge: authToken.tokenLifetimeSeconds * 1000,
      });
      if (!attempt.expectedUserId) {
        await redirectAfterIdentitySignIn(request, response, user);
        return;
      }
      response.redirect(driveConnected ? chooseDriveDestination(attempt) : dashboardUrl);
    } catch (callbackError) {
      if (attempt.expectedUserId) {
        const reason = describeDriveFailure(callbackError);
        response.redirect(`${dashboardUrl}?drive=${reason}`);
        return;
      }
      response.redirect(`${connectUrl}?login=failed`);
    }
  }

  // Returns the signed-in account and its current stored Drive permission.
  async function getSession(request: Request, response: Response) {
    const user = request.authUser ?? null;
    try {
      const connection = user ? await driveCredentialService.readDriveConnection(user.id) : null;
      response.json({ user, drive: authService.describeDriveConnection(connection) });
    } catch {
      response.status(503).json({ error: "AccountUnavailable", message: "Your account could not be loaded." });
    }
  }

  // Gives the signed-in account a same-origin action to remove its Drive permission.
  async function disconnectDrive(request: Request, response: Response) {
    if (request.get("origin") !== webOrigin) {
      response.sendStatus(403);
      return;
    }
    if (!request.authUser) {
      response.status(401).json({ error: "NotSignedIn", message: "Sign in to continue." });
      return;
    }
    try {
      await authService.disconnectDrive(request.authUser.id);
      response.sendStatus(204);
    } catch {
      response.status(503).json({ error: "DriveDisconnectFailed", message: "Google Drive could not be disconnected. Try again." });
    }
  }

  // Accepts sign-out from Killobyte and removes both the server session and browser cookie.
  async function signOut(request: Request, response: Response) {
    if (request.get("origin") !== webOrigin) {
      response.sendStatus(403);
      return;
    }

    await util.promisify(request.session.destroy.bind(request.session))();
    response.clearCookie(sessionCookieName, sessionCookieOptions);
    response.clearCookie(authToken.authCookieName, sessionCookieOptions).sendStatus(204);
  }

  return { startGoogleSignIn, startDriveConnect, finishGoogleSignIn, getSession, disconnectDrive, signOut };
}

export = createAuthController;
