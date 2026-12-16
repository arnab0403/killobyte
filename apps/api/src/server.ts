import cookieParser = require("cookie-parser");
import express = require("express");
import morgan = require("morgan");
import process = require("node:process");
import createAuthRouter = require("./modules/auth/auth.routes");
import authSession = require("./modules/auth/auth.session");
import authToken = require("./modules/auth/auth.token");
import databaseService = require("./modules/database/database.service");
import betaUserRepository = require("./modules/beta-request/beta-user.repository");
import createBetaAccessRouter = require("./modules/beta-request/beta-access.routes");
import createBetaRequestRouter = require("./modules/beta-request/beta-request.routes");
import driveCredentialEncryption = require("./modules/drive-credential/drive-credential.encryption");
import createImageRouter = require("./modules/image/image.routes");
import createImageCompressionRouter = require("./modules/image-compression/image-compression.routes");
import createIpUsageRouter = require("./modules/ip-usage/ip-usage.routes");
import ipUsageRepository = require("./modules/ip-usage/ip-usage.repository");
import compressionWorker = require("./modules/image-compression/image-compression.worker");
import compressorSettings = require("./modules/compressor/compressor.settings");
import uploadUsageRepository = require("./modules/local-compression/local-compression.repository");
import createLocalCompressionRouter = require("./modules/local-compression/local-compression.routes");
import createMeRouter = require("./modules/me/me.routes");
import optimizationRepository = require("./modules/optimization/optimization.repository");
import createOptimizationRouter = require("./modules/optimization/optimization.routes");
import serviceAccountClient = require("./modules/shared/service-account-client");
import sharedFolderTrial = require("./modules/shared/shared-folder-trial");
import sharedFoldersRepository = require("./modules/shared-folders/shared-folders.repository");
import createSharedFoldersRouter = require("./modules/shared-folders/shared-folders.routes");

// Prepares persistence and validates the Drive encryption key (and, for the shared-folder trial,
// the service account key) before serving requests.
async function startServer() {
  const { client, dbName } = await databaseService.connectDatabase();
  try {
    await optimizationRepository.ensureIndexes();
    await ipUsageRepository.ensureIndexes();
    await betaUserRepository.ensureIndexes();
    await uploadUsageRepository.ensureIndexes();
    driveCredentialEncryption.assertEncryptionKeyConfigured();
    console.log(`Image compression: ${compressorSettings.assertCompressorConfigured()}`);
    if (sharedFolderTrial.isSharedFolderTrialEnabled()) {
      serviceAccountClient.assertServiceAccountConfigured();
      await sharedFoldersRepository.ensureIndexes();
    }
  } catch (error) {
    await client.close();
    throw error;
  }
  const sessionStore = authSession.createSessionStore(client, dbName);

  const app = express();
  const port = Number(process.env.PORT || 5001);
  const personalPaths = ["/api/auth", "/api/me", "/api/images", "/api/image-compression", "/api/shared-folders", "/api/jobs", "/api/local-compression", "/api/free-usage", "/api/visitors"];

  app.use(cookieParser());

  // Keeps Google authorization codes out of request logs.
  morgan.token<express.Request>("url", (request) => request.originalUrl.split("?")[0]);
  app.use(morgan("dev"));

  // Reports whether the API process is available.
  app.get("/api/health", (_request, response) => {
    response.json({ status: "ok" });
  });

  // Keeps personalized responses and OAuth callback URLs out of caches and referrers.
  app.use(personalPaths, (_request, response, next) => {
    response.set({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
    next();
  });

  // Shares one persistent store across every signed-in module.
  app.use(personalPaths, authSession.createSessionMiddleware(client, dbName, sessionStore));
  app.use(personalPaths, authToken.loadAuthenticatedUser);

  app.use("/api/auth", createAuthRouter());
  app.use("/api/me", authToken.requireAuthenticatedUser, createMeRouter());
  app.use("/api/images", authToken.requireAuthenticatedUser, createImageRouter());
  app.use("/api/image-compression", authToken.requireAuthenticatedUser, createImageCompressionRouter());
  app.use("/api/jobs", authToken.requireAuthenticatedUser, createOptimizationRouter());
  // Hidden shared-folder trial; every route answers 404 unless SHARED_FOLDER_TRIAL_ENABLED is true.
  app.use("/api/shared-folders", authToken.requireAuthenticatedUser, createSharedFoldersRouter());
  app.use("/api", createIpUsageRouter());
  // The beta sign-up is open to visitors without a Google account; the controller checks the website origin.
  app.use("/api/beta", createBetaRequestRouter());
  // Actions for the separate admin dashboard, which proves itself with ADMIN_API_SECRET.
  app.use("/api/admin/beta-users", createBetaAccessRouter());
  // Anonymous local compression does not need a Google account or session.
  app.use("/api/local-compression", createLocalCompressionRouter());

  // Starts listening only after the database and its indexes are ready.
  app.listen(port, (error) => {
    if (error) throw error;
    compressionWorker.startCompressionWorker();
    console.log(`API listening on http://localhost:${port}`);
  });
}

// Reports startup failures without printing the full error object.
void startServer().catch((error: unknown) => {
  console.error("API startup failed:", error instanceof Error ? error.message : "Unknown error");
  process.exitCode = 1;
});
