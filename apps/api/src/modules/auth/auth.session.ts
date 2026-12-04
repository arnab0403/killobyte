import process = require("node:process");
import session = require("express-session");
import mongoStore = require("connect-mongo");
import type { MongoClient } from "mongodb";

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

// Opens the encrypted session store shared by HTTP requests and background jobs.
function createSessionStore(client: MongoClient, dbName: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET must be set before starting the API.");

  return mongoStore.MongoStore.create({
    clientPromise: Promise.resolve(client),
    dbName,
    collectionName: "sessions",
    cryptoAdapter: mongoStore.createWebCryptoAdapter({ secret }),
  });
}

// Creates the session middleware that every signed-in route must share to see the same sessions.
function createSessionMiddleware(client: MongoClient, dbName: string, store = createSessionStore(client, dbName)) {
  const cookieOptions = readSessionCookieOptions();
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET must be set before starting the API.");

  return session({
    name: sessionCookieName,
    secret,
    store,
    resave: false,
    saveUninitialized: false,
    proxy: cookieOptions.secure,
    cookie: { ...cookieOptions, maxAge: 8 * 60 * 60_000 },
  });
}

export = { sessionCookieName, readWebUrl, readSessionCookieOptions, createSessionStore, createSessionMiddleware };
