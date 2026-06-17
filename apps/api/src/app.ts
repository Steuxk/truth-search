import cors from "@fastify/cors";
import Fastify from "fastify";
import { healthResponseSchema, type HealthResponse } from "@truth-search/shared";
import { checkDatabaseConnection, closeDatabaseConnection } from "./db/client.js";

export function buildApp() {
  const app = Fastify({
    logger: true
  });

  app.register(cors, {
    origin: true
  });

  app.addHook("onClose", async () => {
    await closeDatabaseConnection();
  });

  app.get("/health", async (): Promise<HealthResponse> => {
    const database: HealthResponse["database"] = {
      status: "ok"
    };

    try {
      await checkDatabaseConnection();
    } catch (error) {
      database.status = "error";
      database.message = error instanceof Error ? error.message : "Unknown database connection error";
    }

    const response = {
      status: "ok",
      service: "truth-search-api",
      timestamp: new Date().toISOString(),
      database
    };

    return healthResponseSchema.parse(response);
  });

  return app;
}
