import cors from "@fastify/cors";
import Fastify from "fastify";
import {
  healthResponseSchema,
  importDocumentsResponseSchema,
  type HealthResponse,
  type ImportDocumentsResponse
} from "@truth-search/shared";
import { checkDatabaseConnection, closeDatabaseConnection } from "./db/client.js";
import { importLocalDocuments } from "./import/importDocuments.js";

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

  app.post("/admin/import-documents", async (): Promise<ImportDocumentsResponse> => {
    const response = await importLocalDocuments({ logger: app.log });
    return importDocumentsResponseSchema.parse(response);
  });

  return app;
}
