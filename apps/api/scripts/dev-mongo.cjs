const { MongoMemoryServer } = require("mongodb-memory-server");

// Runs a disposable local MongoDB server for development when no server is installed.
async function startDevelopmentMongo() {
  const server = await MongoMemoryServer.create({ instance: { port: 27017 } });
  console.log(`Local MongoDB ready at ${server.getUri()}`);
  process.stdin.resume();

  // Cleans up the temporary database when the development process stops.
  async function stopDevelopmentMongo() {
    await server.stop();
    process.exit(0);
  }

  process.once("SIGINT", () => { void stopDevelopmentMongo(); });
  process.once("SIGTERM", () => { void stopDevelopmentMongo(); });
}

// Reports setup failures without leaving a hanging development process.
void startDevelopmentMongo().catch((error) => {
  console.error("Local MongoDB could not start:", error instanceof Error ? error.message : "Unknown error");
  process.exitCode = 1;
});
