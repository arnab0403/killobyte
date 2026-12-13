import process = require("node:process");
import createApp = require("./app");
import compressorConfig = require("./config");

// Gives one upload and its compression time to finish before Node closes the connection.
const requestTimeoutMs = 120_000;

// Starts listening only after the settings are valid, and stops cleanly when Docker asks it to.
function startServer() {
  const config = compressorConfig.readConfig();
  const app = createApp(config);

  const server = app.listen(config.port, config.host, (error) => {
    if (error) throw error;
    console.log(`Compressor listening on http://${config.host}:${config.port} with ${config.concurrency} slots`);
  });
  server.requestTimeout = requestTimeoutMs;

  // Finishes the images already being compressed before the process exits.
  function stopServer() {
    console.log("Compressor stopping after the current images finish.");
    server.close(() => process.exit(0));
  }
  process.once("SIGTERM", stopServer);
  process.once("SIGINT", stopServer);
}

// Reports startup failures, such as a missing secret, without printing the full error object.
try {
  startServer();
} catch (error) {
  console.error("Compressor startup failed:", error instanceof Error ? error.message : "Unknown error");
  process.exitCode = 1;
}
