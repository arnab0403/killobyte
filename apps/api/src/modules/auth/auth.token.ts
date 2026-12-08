import crypto = require("node:crypto");
import process = require("node:process");
import userRepository = require("../user/user.repository");
import type { NextFunction, Request, Response } from "express";
import type { AuthUser } from "./auth.types";

const authCookieName = "killobyte_auth";
const tokenLifetimeSeconds = 8 * 60 * 60;
const encodedHeader = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");

declare module "express-serve-static-core" {
  interface Request {
    authUser?: AuthUser;
  }
}

// Uses a separate signing key so the session secret has one purpose per cookie format.
function signingKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET must be set before starting the API.");
  return crypto.createHmac("sha256", secret).update("killobyte-auth-jwt-v1").digest();
}

// Signs a short-lived JWT bound to the server session that holds Drive credentials.
function issueUserToken(userId: string, sessionId: string) {
  const issuedAt = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(JSON.stringify({
    iss: "killobyte-api",
    aud: "killobyte-web",
    sub: userId,
    sid: sessionId,
    iat: issuedAt,
    exp: issuedAt + tokenLifetimeSeconds,
  })).toString("base64url");
  const content = `${encodedHeader}.${payload}`;
  const signature = crypto.createHmac("sha256", signingKey()).update(content).digest("base64url");
  return `${content}.${signature}`;
}

// Accepts only this API's HS256 tokens while checking their signature and expiry.
function verifyUserToken(token: unknown) {
  if (typeof token !== "string" || token.length > 4096) return null;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== encodedHeader || !parts[1] || !parts[2]) return null;

  const content = `${parts[0]}.${parts[1]}`;
  const expected = crypto.createHmac("sha256", signingKey()).update(content).digest();
  const received = Buffer.from(parts[2], "base64url");
  if (received.length !== expected.length || !crypto.timingSafeEqual(received, expected)) return null;

  try {
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as Record<string, unknown>;
    const now = Math.floor(Date.now() / 1000);
    if (payload.iss !== "killobyte-api" || payload.aud !== "killobyte-web") return null;
    if (typeof payload.sub !== "string" || !payload.sub || typeof payload.sid !== "string" || !payload.sid) return null;
    if (typeof payload.iat !== "number" || typeof payload.exp !== "number") return null;
    if (!Number.isInteger(payload.iat) || !Number.isInteger(payload.exp)) return null;
    if (payload.iat > now || payload.exp <= now || payload.exp - payload.iat !== tokenLifetimeSeconds) return null;
    return { userId: payload.sub, sessionId: payload.sid };
  } catch {
    return null;
  }
}

// Reloads the user's current profile from MongoDB for each authenticated request.
async function loadAuthenticatedUser(request: Request, response: Response, next: NextFunction) {
  const token = verifyUserToken(request.cookies?.[authCookieName]);
  if (!token || token.sessionId !== request.sessionID || request.session.user?.id !== token.userId) {
    next();
    return;
  }

  try {
    const profile = await userRepository.findUserById(token.userId);
    if (profile) {
      request.authUser = {
        id: profile._id,
        name: profile.name,
        email: profile.email,
        avatarUrl: profile.avatarUrl,
        plan: profile.plan === "premium" ? "premium" : "free",
      };
    }
    next();
  } catch {
    response.status(503).json({ error: "AccountUnavailable", message: "Your account could not be loaded." });
  }
}

// Refuses private API routes unless both the JWT and its stored session are valid.
function requireAuthenticatedUser(request: Request, response: Response, next: NextFunction) {
  if (!request.authUser) {
    response.status(401).json({ error: "NotSignedIn", message: "Sign in to continue." });
    return;
  }
  next();
}

export = { authCookieName, tokenLifetimeSeconds, issueUserToken, verifyUserToken, loadAuthenticatedUser, requireAuthenticatedUser };
