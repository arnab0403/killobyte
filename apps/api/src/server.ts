import cookieParser = require("cookie-parser");
import express = require("express");
import morgan = require("morgan");
import process = require("node:process");
import createAuthRouter = require("./modules/auth/auth.routes");
import authSession = require("./modules/auth/auth.session");
import createImageRouter = require("./modules/image/image.routes");
import createImageCompressionRouter = require("./modules/image-compression/image-compression.routes");
import createLocalCompressionRouter = require("./modules/local-compression/local-compression.routes");

const app = express();
const PORT = Number(process.env.PORT || 5001);

// Makes request cookies available to any route that needs them.
app.use(cookieParser());

// Logs paths without query parameters that can contain Google authorization codes.
morgan.token<express.Request>("url", (request) => request.originalUrl.split("?")[0]);
app.use(morgan("dev"));


// simple way to check whether Express is running.
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

const personalPaths = ["/api/auth", "/api/images", "/api/image-compression"];

// Keeps personalized responses and OAuth callback URLs out of caches and referrers.
app.use(personalPaths, (_request, response, next) => {
  response.set({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
  next();
});

// One shared instance lets every module read sessions created during sign-in.
app.use(personalPaths, authSession.createSessionMiddleware());

app.use("/api/auth", createAuthRouter());
app.use("/api/images", createImageRouter());
app.use("/api/image-compression", createImageCompressionRouter());
// Needs no session, because visitors compress their own files without signing in.
app.use("/api/local-compression", createLocalCompressionRouter());

// Reports the startup URL or surfaces a port binding error.
app.listen(PORT, (error) => {
  if (error) {
    throw error;
  }

  console.log(`API listening on http://localhost:${PORT}`);
});
