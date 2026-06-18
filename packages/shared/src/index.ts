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
  matchedKeywords: z.array(z.string()),
  rank: z.number()
});

export const searchResponseSchema = z.object({
  query: z.string(),
  resultCount: z.number().int().nonnegative(),
  results: z.array(searchResultSchema)
});

export type SearchResult = z.infer<typeof searchResultSchema>;
export type SearchResponse = z.infer<typeof searchResponseSchema>;
