import cookieParser = require("cookie-parser");
import express = require("express");
import morgan = require("morgan");
import process = require("node:process");
import createAuthRouter = require("./modules/auth/auth.routes");

const app = express();
const PORT = Number(process.env.PORT || 5001);

// Makes request cookies available to any route that needs them.
app.use(cookieParser());

// Logs paths without query parameters that can contain Google authorization codes.
morgan.token<express.Request>("url", (request) => request.path);
app.use(morgan("dev"));


// simple way to check whether Express is running.
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", createAuthRouter());

// Reports the startup URL or surfaces a port binding error.
app.listen(PORT, (error) => {
  if (error) {
    throw error;
  }

  console.log(`API listening on http://localhost:${PORT}`);
});
