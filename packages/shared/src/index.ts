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
