import cors from "@fastify/cors";
import Fastify from "fastify";
import { ZodError } from "zod";
import {
  chunkDetailResponseSchema,
  chunkDetailQuerySchema,
  documentDetailResponseSchema,
  documentsListResponseSchema,
  healthResponseSchema,
  importDocumentsResponseSchema,
  reindexEmbeddingsRequestSchema,
  reindexEmbeddingsResponseSchema,
  searchQuerySchema,
  searchResponseSchema,
  uuidRouteParamSchema,
  type ChunkDetailResponse,
  type DocumentDetailResponse,
  type DocumentsListResponse,
  type HealthResponse,
  type ImportDocumentsResponse,
  type ReindexEmbeddingsResponse,
  type SearchResponse
} from "@truth-search/shared";
import { checkDatabaseConnection, closeDatabaseConnection } from "./db/client.js";
import { getChunkDetail, getDocumentDetail, listDocuments, NotFoundError } from "./documents/readDocuments.js";
import { reindexChunkEmbeddings } from "./embeddings/reindexEmbeddings.js";
import { importLocalDocuments } from "./import/importDocuments.js";
import { searchHybridDocuments } from "./search/keywordSearch.js";
import { importTjcOrgArticles } from "./import/importTjcOrgArticles.js";
import { importTjcBibleStudyGuides } from "./import/importTjcBibleStudyGuides.js";
import { importProverbsNotes } from "./import/importProverbsNotes.js";
import { reindexMissingEmbeddingsAfterImport } from "./import/reindexAfterImport.js";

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

    if (error instanceof NotFoundError) {
      return reply.status(404).send({
        statusCode: 404,
        error: "Not Found",
        message: error.message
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
    await reindexMissingEmbeddingsAfterImport(response, app.log);
    return importDocumentsResponseSchema.parse(response);
  });

  app.post("/admin/import-tjc-org", async (): Promise<ImportDocumentsResponse> => {
    const response = await importTjcOrgArticles({ logger: app.log });
    await reindexMissingEmbeddingsAfterImport(response, app.log);
    return importDocumentsResponseSchema.parse(response);
  });

  app.post("/admin/import-tjc-bsg", async (): Promise<ImportDocumentsResponse> => {
    const response = await importTjcBibleStudyGuides({ logger: app.log });
    await reindexMissingEmbeddingsAfterImport(response, app.log);
    return importDocumentsResponseSchema.parse(response);
  });

  app.post("/admin/import-proverbs-notes", async (): Promise<ImportDocumentsResponse> => {
    const response = await importProverbsNotes({ logger: app.log });
    await reindexMissingEmbeddingsAfterImport(response, app.log);
    return importDocumentsResponseSchema.parse(response);
  });

  app.post("/admin/reindex", async (request): Promise<ReindexEmbeddingsResponse> => {
    const body = reindexEmbeddingsRequestSchema.parse(request.body);
    const response = await reindexChunkEmbeddings(body);
    return reindexEmbeddingsResponseSchema.parse(response);
  });

  app.get("/search", async (request): Promise<SearchResponse> => {
    const query = searchQuerySchema.parse(request.query);
    const response = await searchHybridDocuments(query);
    return searchResponseSchema.parse(response);
  });

  app.get("/documents", async (): Promise<DocumentsListResponse> => {
    const response = await listDocuments();
    return documentsListResponseSchema.parse(response);
  });

  app.get("/documents/:id", async (request): Promise<DocumentDetailResponse> => {
    const params = uuidRouteParamSchema.parse(request.params);
    const response = await getDocumentDetail(params.id);
    return documentDetailResponseSchema.parse(response);
  });

  app.get("/chunks/:id", async (request): Promise<ChunkDetailResponse> => {
    const params = uuidRouteParamSchema.parse(request.params);
    const query = chunkDetailQuerySchema.parse(request.query);
    const response = await getChunkDetail(params.id, query);
    return chunkDetailResponseSchema.parse(response);
  });

  return app;
}
