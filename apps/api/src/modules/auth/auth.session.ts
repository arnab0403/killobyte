import crypto = require("node:crypto");
import process = require("node:process");
import session = require("express-session");

const sessionCookieName = "killobyte_session";

// Reads the web app address that sign-in redirects and cookie security depend on.
function readWebUrl() {
  return new URL(process.env.WEB_ORIGIN || "http://localhost:3000");
}

// Describes the session cookie the same way for creating it and clearing it.
function readSessionCookieOptions() {
  const secure = readWebUrl().protocol === "https:";
  // SameSite Lax allows the browser to send the session cookie on Google's top-level redirect.
  return { httpOnly: true, sameSite: "lax" as const, secure, path: "/" };
}

// Creates the session middleware that every signed-in route must share to see the same sessions.
function createSessionMiddleware() {
  const cookieOptions = readSessionCookieOptions();

  return session({
    name: sessionCookieName,
    secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex"),
    resave: false,
    saveUninitialized: false,
    proxy: cookieOptions.secure,
    cookie: { ...cookieOptions, maxAge: 8 * 60 * 60_000 },
  });
}

export = { sessionCookieName, readWebUrl, readSessionCookieOptions, createSessionMiddleware };
