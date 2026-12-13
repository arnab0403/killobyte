import express = require("express");
import createCompressionCapacity = require("./modules/compression/compression.capacity");
import createCompressionRouter = require("./modules/compression/compression.routes");
import type { NextFunction, Request, Response } from "express";
import type { CompressorConfig } from "./config.types";

// Builds the HTTP app separately from listening, so tests can run it on a random port.
function createApp({ secret, concurrency }: Pick<CompressorConfig, "secret" | "concurrency">) {
  const app = express();
  const capacity = createCompressionCapacity(concurrency);
  app.disable("x-powered-by");

  // Lets Docker and the API see that the service is up and how busy it is. It reveals no image data.
  app.get("/health", (_request, response) => {
    response.set("Cache-Control", "no-store").json({
      status: "ok",
      activeCompressions: capacity.readActiveCount(),
      maxCompressions: capacity.limit,
    });
  });

  app.use("/v1", createCompressionRouter({ secret, capacity }));

  // Answers unknown paths in the same JSON shape as every other error.
  app.use((_request: Request, response: Response) => {
    response.status(404).json({ error: "NotFound", message: "This compressor path does not exist." });
  });

  // Hides internal error details from the caller and keeps the response in JSON.
  app.use((error: unknown, _request: Request, response: Response, _next: NextFunction) => {
    console.error("Unexpected compressor error:", error instanceof Error ? error.message : "Unknown error");
    if (response.headersSent) return;
    response.status(500).json({ error: "CompressorError", message: "The compressor could not handle this request." });
  });

  return app;
}

export = createApp;
