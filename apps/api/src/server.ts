import express = require("express");
import morgan = require("morgan");
import process = require("node:process");

const app = express();
const PORT = Number(process.env.PORT || 5001);

app.use(morgan("dev"));


// simple way to check whether Express is running.
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Reports the startup URL or surfaces a port binding error.
app.listen(PORT, (error) => {
  if (error) {
    throw error;
  }

  console.log(`API listening on http://localhost:${PORT}`);
});
