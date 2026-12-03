import assert = require("node:assert/strict");
import express = require("express");
import mongodb = require("mongodb");
import authSession = require("../src/modules/auth/auth.session");
import authToken = require("../src/modules/auth/auth.token");

// Seeds a test-only session and checks the running web and API services together.
async function verifySignedInFlow() {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB_NAME;
  if (!uri || !dbName || !dbName.startsWith("killobyte_smoke_")) {
    throw new Error("Use an isolated killobyte_smoke_ database for this check.");
  }

  const client = new mongodb.MongoClient(uri);
  await client.connect();
  const userId = "smoke-google-user";
  await client.db(dbName).collection("users").updateOne(
    { _id: userId },
    {
      $set: {
        name: "Smoke Test User",
        email: "smoke@example.com",
        avatarUrl: null,
        lastLoginAt: new Date(),
        imagesOptimized: 2,
        totalBytesSaved: 2048,
      },
      $setOnInsert: { createdAt: new Date() },
    },
    { upsert: true },
  );
  await client.db(dbName).collection("optimizationResults").deleteMany({ userId });
  await client.db(dbName).collection("optimizationResults").insertMany([
    {
      userId,
      sourceFileId: "smoke-source-1",
      outputFileId: "smoke-copy-1",
      originalBytes: 2048,
      optimizedBytes: 1024,
      bytesSaved: 1024,
      lastJobId: "smoke-job",
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      userId,
      sourceFileId: "smoke-source-2",
      outputFileId: "smoke-copy-2",
      originalBytes: 2048,
      optimizedBytes: 1024,
      bytesSaved: 1024,
      lastJobId: "smoke-job",
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ]);

  const app = express();
  app.use(authSession.createSessionMiddleware(client, dbName));
  // Creates a browser cookie using the same session middleware as the real API.
  app.get("/seed", (request, response) => {
    request.session.user = { id: userId };
    // Waits for MongoDB to store the session before using its cookie.
    request.session.save((error) => {
      if (error) {
        response.status(500).json({ error: "SessionSaveFailed" });
        return;
      }
      response.cookie(authToken.authCookieName, authToken.issueUserToken(userId, request.sessionID), {
        ...authSession.readSessionCookieOptions(),
        maxAge: authToken.tokenLifetimeSeconds * 1000,
      });
      response.json({ ready: true });
    });
  });
  const server = app.listen(0);

  try {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Test server did not start.");
    const seed = await fetch(`http://127.0.0.1:${address.port}/seed`);
    const cookies = seed.headers.getSetCookie().map((value) => value.split(";")[0]);
    if (!cookies.some((value) => value.startsWith("killobyte_session=")) ||
        !cookies.some((value) => value.startsWith("killobyte_auth="))) {
      throw new Error("The test authentication cookies were not created.");
    }

    const headers = { Cookie: cookies.join("; ") };
    const account = await fetch("http://localhost:3000/api/me", { headers });
    assert.equal(account.status, 200);
    const accountData = await account.json() as { user: { name: string }; stats: { imagesOptimized: number; totalBytesSaved: number } };
    assert.equal(accountData.user.name, "Smoke Test User");
    assert.equal(accountData.stats.imagesOptimized, 2);
    assert.equal(accountData.stats.totalBytesSaved, 2048);

    await client.db(dbName).collection("users").updateOne({ _id: userId }, { $set: { name: "Updated Smoke User" } });
    const refreshedAccount = await fetch("http://localhost:3000/api/me", { headers });
    assert.equal(refreshedAccount.status, 200);
    assert.equal((await refreshedAccount.json() as { user: { name: string } }).user.name, "Updated Smoke User");

    const sessionOnly = { Cookie: cookies.filter((value) => !value.startsWith("killobyte_auth=")).join("; ") };
    assert.equal((await fetch("http://localhost:3000/api/me", { headers: sessionOnly })).status, 401);

    const dashboard = await fetch("http://localhost:3000/dashboard", { headers });
    assert.equal(dashboard.status, 200);
    const dashboardHtml = await dashboard.text();
    assert.match(dashboardHtml, /Updated Smoke User/);
    assert.match(dashboardHtml, /Images optimized/);
    assert.match(dashboardHtml, /Connect Google Drive/);

    const activity = await fetch("http://localhost:3000/activity", { headers });
    assert.equal(activity.status, 200);
    assert.match(await activity.text(), /No optimization jobs yet/);

    const images = await fetch("http://localhost:3000/api/drive/images", { headers });
    assert.equal(images.status, 401);
    assert.equal((await images.json() as { error: string }).error, "DriveNotConnected");

    const logout = await fetch("http://localhost:3000/api/auth/logout", {
      method: "POST",
      headers: { ...headers, Origin: "http://localhost:3000" },
    });
    assert.equal(logout.status, 204);
    const afterLogout = await fetch("http://localhost:3000/api/me", { headers });
    assert.equal(afterLogout.status, 401);
    console.log("Signed-in account, dashboard, and activity checks passed.");
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
    await client.db(dbName).collection("optimizationResults").deleteMany({ userId });
    await client.db(dbName).collection("users").deleteOne({ _id: userId });
    await client.close();
  }
}

void verifySignedInFlow().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
