import { z } from "zod";

export const healthResponseSchema = z.object({
  status: z.literal("ok"),
  service: z.literal("truth-search-api"),
  timestamp: z.string().datetime(),
  database: z.object({
    status: z.enum(["ok", "error"]),
    message: z.string().optional()
  })
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const importedDocumentSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  sourceFilePath: z.string(),
  sourceFileName: z.string(),
  chunkCount: z.number().int().nonnegative()
});

export const importDocumentsResponseSchema = z.object({
  status: z.literal("ok"),
  documentsDirectory: z.string(),
  importedFileCount: z.number().int().nonnegative(),
  importedChunkCount: z.number().int().nonnegative(),
  skippedFileCount: z.number().int().nonnegative(),
  importedDocuments: z.array(importedDocumentSchema),
  skippedFiles: z.array(
    z.object({
      sourceFilePath: z.string(),
      reason: z.string()
    })
  )
});

export type ImportedDocument = z.infer<typeof importedDocumentSchema>;
export type ImportDocumentsResponse = z.infer<typeof importDocumentsResponseSchema>;

export const reindexEmbeddingsRequestSchema = z
  .object({
    all: z.boolean().default(false),
    batchSize: z.number().int().min(1).max(200).default(50)
  })
  .default({});

export const reindexEmbeddingsResponseSchema = z.object({
  status: z.literal("ok"),
  provider: z.string(),
  dimensions: z.number().int().positive(),
  totalChunkCount: z.number().int().nonnegative(),
  chunksNeedingEmbeddings: z.number().int().nonnegative(),
  processedChunkCount: z.number().int().nonnegative(),
  skippedChunkCount: z.number().int().nonnegative(),
  updatedChunkCount: z.number().int().nonnegative(),
  mode: z.enum(["missing", "all"])
});

export type ReindexEmbeddingsRequest = z.infer<typeof reindexEmbeddingsRequestSchema>;
export type ReindexEmbeddingsResponse = z.infer<typeof reindexEmbeddingsResponseSchema>;

export const searchQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .min(1, "Search query is required")
    .max(200, "Search query must be 200 characters or less"),
  limit: z.coerce.number().int().min(1).max(50).default(20)
});

export type SearchQuery = z.infer<typeof searchQuerySchema>;

export const searchResultSchema = z.object({
  chunkId: z.string().uuid(),
  documentId: z.string().uuid(),
  heading: z.string().nullable(),
  topic: z.string().nullable(),
  documentTitle: z.string(),
  documentType: z.string().nullable(),
  documentDate: z.string().nullable(),
  excerpt: z.string(),
  sourceFileName: z.string(),
  sourceType: z.string().nullable(),
  sourceName: z.string().nullable(),
  sourcePriority: z.string().nullable(),
  matchedKeywords: z.array(z.string()),
  rank: z.number(),
  keywordScore: z.number(),
  semanticScore: z.number(),
  combinedScore: z.number(),
  matchSource: z.enum(["keyword", "semantic", "hybrid"]),
  scoreExplanation: z.string()
});

export const searchResponseSchema = z.object({
  query: z.string(),
  resultCount: z.number().int().nonnegative(),
  featuredResults: z.array(searchResultSchema),
  results: z.array(searchResultSchema)
});

export type SearchResult = z.infer<typeof searchResultSchema>;
export type SearchResponse = z.infer<typeof searchResponseSchema>;

export const uuidRouteParamSchema = z.object({
  id: z.string().uuid()
});

export type UuidRouteParam = z.infer<typeof uuidRouteParamSchema>;

export const chunkDetailQuerySchema = z.object({
  q: z.string().trim().min(1).max(200).optional(),
  rank: z.coerce.number().int().min(1).max(50).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20)
});

export type ChunkDetailQuery = z.infer<typeof chunkDetailQuerySchema>;

export const documentSummarySchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  sourceFileName: z.string(),
  sourceFilePath: z.string(),
  documentType: z.string().nullable(),
  date: z.string().nullable(),
  description: z.string().nullable(),
  chunkCount: z.number().int().nonnegative(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime()
});

export const documentChunkSummarySchema = z.object({
  id: z.string().uuid(),
  documentId: z.string().uuid(),
  chunkIndex: z.number().int().nonnegative(),
  heading: z.string().nullable(),
  topic: z.string().nullable(),
  excerpt: z.string().nullable(),
  bibleReferences: z.array(z.string()),
  keywords: z.array(z.string()),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime()
});

export const documentsListResponseSchema = z.object({
  documents: z.array(documentSummarySchema)
});

export const documentDetailResponseSchema = z.object({
  document: documentSummarySchema,
  chunks: z.array(documentChunkSummarySchema)
});

export const chunkDocumentSchema = documentSummarySchema.omit({
  chunkCount: true
});

export const chunkContextSchema = z.object({
  id: z.string().uuid(),
  documentId: z.string().uuid(),
  chunkIndex: z.number().int().nonnegative(),
  heading: z.string().nullable(),
  topic: z.string().nullable(),
  chunkText: z.string(),
  excerpt: z.string().nullable(),
  bibleReferences: z.array(z.string()),
  keywords: z.array(z.string()),
  metadata: z.record(z.unknown()),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime()
});

export const chunkDetailResponseSchema = z.object({
  chunk: chunkContextSchema,
  document: chunkDocumentSchema,
  previousChunk: chunkContextSchema.nullable(),
  nextChunk: chunkContextSchema.nullable(),
  searchContext: z
    .object({
      currentResult: searchResultSchema,
      previousSearchResult: searchResultSchema.nullable(),
      nextSearchResult: searchResultSchema.nullable(),
      query: z.string(),
      resultIndex: z.number().int().positive(),
      resultCount: z.number().int().nonnegative()
    })
    .nullable()
});

export const databaseTableNameSchema = z.enum(["documents", "chunks"]);

export const databaseTableSummarySchema = z.object({
  name: databaseTableNameSchema,
  rowCount: z.number().int().nonnegative(),
  description: z.string()
});

export const databaseOverviewResponseSchema = z.object({
  tables: z.array(databaseTableSummarySchema)
});

export const databaseTableQuerySchema = z.object({
  table: databaseTableNameSchema,
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0)
});

export const databaseTableResponseSchema = z.object({
  table: databaseTableNameSchema,
  columns: z.array(z.string()),
  rows: z.array(z.record(z.unknown())),
  totalRows: z.number().int().nonnegative(),
  limit: z.number().int().min(1).max(200),
  offset: z.number().int().min(0)
});

export type DocumentSummary = z.infer<typeof documentSummarySchema>;
export type DocumentChunkSummary = z.infer<typeof documentChunkSummarySchema>;
export type DocumentsListResponse = z.infer<typeof documentsListResponseSchema>;
export type DocumentDetailResponse = z.infer<typeof documentDetailResponseSchema>;
export type ChunkDocument = z.infer<typeof chunkDocumentSchema>;
export type ChunkContext = z.infer<typeof chunkContextSchema>;
export type ChunkDetailResponse = z.infer<typeof chunkDetailResponseSchema>;
export type DatabaseTableName = z.infer<typeof databaseTableNameSchema>;
export type DatabaseTableSummary = z.infer<typeof databaseTableSummarySchema>;
export type DatabaseOverviewResponse = z.infer<typeof databaseOverviewResponseSchema>;
export type DatabaseTableQuery = z.infer<typeof databaseTableQuerySchema>;
export type DatabaseTableResponse = z.infer<typeof databaseTableResponseSchema>;
