import cors from "@fastify/cors";
import Fastify from "fastify";
import { ZodError } from "zod";
import {
  healthResponseSchema,
  importDocumentsResponseSchema,
  searchQuerySchema,
  searchResponseSchema,
  type HealthResponse,
  type ImportDocumentsResponse,
  type SearchResponse
} from "@truth-search/shared";
import { checkDatabaseConnection, closeDatabaseConnection } from "./db/client.js";
import { importLocalDocuments } from "./import/importDocuments.js";
import { searchKeywordDocuments } from "./search/keywordSearch.js";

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

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ZodError) {
      return reply.status(400).send({
        statusCode: 400,
        error: "Bad Request",
        message: "Request validation failed",
        issues: error.issues
      });
    }

    request.log.error(error);
    return reply.status(500).send({
      statusCode: 500,
      error: "Internal Server Error",
      message: "Internal Server Error"
    });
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

  app.get("/search", async (request): Promise<SearchResponse> => {
    const query = searchQuerySchema.parse(request.query);
    const response = await searchKeywordDocuments(query);
    return searchResponseSchema.parse(response);
  });

  return app;
}
