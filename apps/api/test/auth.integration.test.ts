import assert = require("node:assert/strict");
import crypto = require("node:crypto");
import express = require("express");
import cookieParser = require("cookie-parser");
import databaseService = require("../src/modules/database/database.service");
import authSession = require("../src/modules/auth/auth.session");
import authToken = require("../src/modules/auth/auth.token");
import authRepository = require("../src/modules/auth/auth.repository");
import createAuthRouter = require("../src/modules/auth/auth.routes");
import createMeRouter = require("../src/modules/me/me.routes");
import userRepository = require("../src/modules/user/user.repository");

// Exercises the real authentication middleware against an isolated MongoDB database.
async function verifyDatabaseBackedLogin() {
  const dbName = `killobyte_test_${crypto.randomUUID().replaceAll("-", "")}`;
  process.env.MONGODB_URI = process.env.TEST_MONGODB_URI || "mongodb://127.0.0.1:27017";
  process.env.MONGODB_DB_NAME = dbName;
  process.env.SESSION_SECRET ||= "test-only-session-secret-with-enough-entropy";
  process.env.WEB_ORIGIN = "http://localhost:3000";
  const { client } = await databaseService.connectDatabase();
  const exchangeGoogleCode = authRepository.exchangeGoogleCode;
  // Supplies a verified Google identity without making a network OAuth request.
  authRepository.exchangeGoogleCode = async () => ({
    identity: {
      sub: "google-account",
      nonce: "test-nonce",
      email: "first@example.com",
      email_verified: true,
      name: "First Name",
      picture: "https://lh3.googleusercontent.com/test-avatar",
    },
    tokens: {},
  });
  const app = express();
  app.use(cookieParser());
  app.use(authSession.createSessionMiddleware(client, dbName));
  app.use(authToken.loadAuthenticatedUser);

  // Starts a test OAuth attempt that the real callback handler can complete.
  app.get("/seed", async (request, response) => {
    request.session.googleSignIn = {
      state: "test-state",
      nonce: "test-nonce",
      codeVerifier: "test-code-verifier",
      startedAt: Date.now(),
    };
    request.session.save((error) => {
      if (error) {
        response.sendStatus(500);
        return;
      }
      response.json({ ready: true });
    });
  });
  app.use("/api/me", authToken.requireAuthenticatedUser, createMeRouter());
  app.use("/api/auth", createAuthRouter());
  const server = app.listen(0);

  try {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("The test API did not start.");
    const origin = `http://127.0.0.1:${address.port}`;
    const attempt = await fetch(`${origin}/seed`);
    assert.equal(attempt.status, 200);
    const attemptCookie = attempt.headers.getSetCookie()[0]?.split(";")[0];
    if (!attemptCookie) throw new Error("The OAuth attempt did not create a session cookie.");
    const login = await fetch(`${origin}/api/auth/google/callback?code=test-code&state=test-state`, {
      headers: { Cookie: attemptCookie },
      redirect: "manual",
    });
    assert.equal(login.status, 302);
    const savedUser = await userRepository.findUserById("google-account");
    assert.equal(savedUser?.name, "First Name");
    const cookies = login.headers.getSetCookie().map((value) => value.split(";")[0]);
    assert.equal(cookies.length, 2);
    const headers = { Cookie: cookies.join("; ") };

    const firstAccount = await fetch(`${origin}/api/me`, { headers });
    assert.equal(firstAccount.status, 200);
    assert.equal((await firstAccount.json() as { user: { name: string } }).user.name, "First Name");

    await client.db(dbName).collection("users").updateOne(
      { _id: "google-account" },
      { $set: { name: "Updated Name", avatarUrl: "https://lh3.googleusercontent.com/new-avatar" } },
    );
    const refreshedAccount = await fetch(`${origin}/api/me`, { headers });
    assert.equal(refreshedAccount.status, 200);
    const currentUser = (await refreshedAccount.json() as { user: { name: string; avatarUrl: string } }).user;
    assert.equal(currentUser.name, "Updated Name");
    assert.equal(currentUser.avatarUrl, "https://lh3.googleusercontent.com/new-avatar");

    const sessionOnly = { Cookie: cookies.filter((value) => !value.startsWith("killobyte_auth=")).join("; ") };
    assert.equal((await fetch(`${origin}/api/me`, { headers: sessionOnly })).status, 401);
    const badToken = { Cookie: headers.Cookie.replace(/killobyte_auth=[^;]+/, "killobyte_auth=invalid") };
    assert.equal((await fetch(`${origin}/api/me`, { headers: badToken })).status, 401);

    const logout = await fetch(`${origin}/api/auth/logout`, {
      method: "POST",
      headers: { ...headers, Origin: "http://localhost:3000" },
    });
    assert.equal(logout.status, 204);
    assert.equal(logout.headers.getSetCookie().length, 2);
    assert.equal((await fetch(`${origin}/api/me`, { headers })).status, 401);
  } finally {
    authRepository.exchangeGoogleCode = exchangeGoogleCode;
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
    await client.db(dbName).dropDatabase();
    await client.close();
  }
}

void verifyDatabaseBackedLogin().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
