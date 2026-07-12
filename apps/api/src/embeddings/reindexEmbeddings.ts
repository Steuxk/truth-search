import { count, eq, isNull, sql } from "drizzle-orm";
import type { ReindexEmbeddingsRequest, ReindexEmbeddingsResponse } from "@truth-search/shared";
import { getDatabase } from "../db/client.js";
import { chunks } from "../db/schema.js";
import { createEmbeddingService } from "./index.js";

export async function reindexChunkEmbeddings(
  options: ReindexEmbeddingsRequest = { all: false, batchSize: 10 }
): Promise<ReindexEmbeddingsResponse> {
  const { db } = getDatabase();
  const embeddingService = createEmbeddingService();
  const batchSize = options.batchSize;
  const shouldReindexAll = options.all;

  const [totalChunkResult] = await db.select({ value: count() }).from(chunks);
  const [missingChunkResult] = await db.select({ value: count() }).from(chunks).where(isNull(chunks.embedding));

  const totalChunkCount = totalChunkResult?.value ?? 0;
  const chunksNeedingEmbeddings = shouldReindexAll ? totalChunkCount : missingChunkResult?.value ?? 0;
  let processedChunkCount = 0;
  let updatedChunkCount = 0;

  while (true) {
    const chunkBatch = await findChunksForEmbedding({
      all: shouldReindexAll,
      limit: batchSize,
      offset: shouldReindexAll ? processedChunkCount : 0
    });

    if (chunkBatch.length === 0) {
      break;
    }

    const embeddings = await embeddingService.embedBatch(chunkBatch.map((chunk) => chunk.searchText ?? chunk.chunkText));

    for (const [index, chunk] of chunkBatch.entries()) {
      const embedding = embeddings[index];

      if (!embedding) {
        continue;
      }

      validateEmbeddingDimensions(embedding, embeddingService.dimensions);

      await db
        .update(chunks)
        .set({
          embedding: sql`${formatVector(embedding)}::vector`,
          updatedAt: sql`now()`
        })
        .where(eq(chunks.id, chunk.id));

      updatedChunkCount += 1;
    }

    processedChunkCount += chunkBatch.length;
  }

  return {
    status: "ok",
    provider: embeddingService.providerName,
    dimensions: embeddingService.dimensions,
    totalChunkCount,
    chunksNeedingEmbeddings,
    processedChunkCount,
    skippedChunkCount: totalChunkCount - chunksNeedingEmbeddings,
    updatedChunkCount,
    mode: shouldReindexAll ? "all" : "missing"
  };
}

async function findChunksForEmbedding(options: { all: boolean; limit: number; offset: number }) {
  const { db } = getDatabase();

  if (options.all) {
    const rows = await db
      .select({
        id: chunks.id,
        chunkText: chunks.chunkText,
        aiTranslationHeading: chunks.aiTranslationHeading,
        aiTranslationText: chunks.aiTranslationText,
        metadata: chunks.metadata
      })
      .from(chunks)
      .orderBy(chunks.id)
      .offset(options.offset)
      .limit(options.limit);

    return rows.map((row) => ({
      id: row.id,
      chunkText: row.chunkText,
      searchText: getEmbeddingText(row)
    }));
  }

  const rows = await db
    .select({
      id: chunks.id,
      chunkText: chunks.chunkText,
      aiTranslationHeading: chunks.aiTranslationHeading,
      aiTranslationText: chunks.aiTranslationText,
      metadata: chunks.metadata
    })
    .from(chunks)
    .where(isNull(chunks.embedding))
    .orderBy(chunks.id)
    .limit(options.limit);

  return rows.map((row) => ({
    id: row.id,
    chunkText: row.chunkText,
    searchText: getEmbeddingText(row)
  }));
}

function getEmbeddingText(row: {
  chunkText: string;
  aiTranslationHeading: string | null;
  aiTranslationText: string | null;
  metadata: Record<string, unknown>;
}) {
  const translationText = [row.aiTranslationHeading, row.aiTranslationText]
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .join("\n\n")
    .trim();

  if (translationText) {
    return translationText;
  }

  return getSearchText(row.metadata);
}

function getSearchText(metadata: Record<string, unknown>) {
  return typeof metadata.search_text === "string" && metadata.search_text.trim().length > 0
    ? metadata.search_text
    : null;
}

function validateEmbeddingDimensions(embedding: number[], dimensions: number) {
  if (embedding.length !== dimensions) {
    throw new Error(`Embedding provider returned ${embedding.length} dimensions, expected ${dimensions}.`);
  }
}

export function formatVector(embedding: number[]) {
  return `[${embedding.join(",")}]`;
}
