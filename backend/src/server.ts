import { createServer } from "node:http";
import { createApp } from "./app";
import { env } from "./config/env";
import { prisma } from "./config/database";

const server = createServer(createApp());
let isShuttingDown = false;

const shutdown = (signal: string): void => {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;
  console.info(`${signal} received; shutting down gracefully`);

  server.close((serverError) => {
    void prisma.$disconnect().then(() => {
      if (serverError) {
        console.error("HTTP server shutdown failed:", serverError);
        process.exitCode = 1;
      }
    }).catch((databaseError: unknown) => {
      console.error("Database shutdown failed:", databaseError);
      process.exitCode = 1;
    });
  });
};

server.listen(env.PORT, () => {
  console.info(`Event Booking API listening on port ${env.PORT}`);
});

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

server.on("error", (error) => {
  console.error("HTTP server failed:", error);
  process.exitCode = 1;
});
