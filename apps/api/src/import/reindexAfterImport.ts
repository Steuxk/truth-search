import type { ReindexEmbeddingsResponse } from "@truth-search/shared";
import { reindexChunkEmbeddings } from "../embeddings/reindexEmbeddings.js";

type ImportResultWithChunkCount = {
  importedChunkCount?: number;
  chunksImported?: number;
};

type Logger = {
  info?: (message: string) => void;
  log?: (message: string) => void;
};

export type ImportResultWithEmbeddingReindex<T> = T & {
  embeddingReindex: ReindexEmbeddingsResponse | null;
};

export async function reindexMissingEmbeddingsAfterImport<T extends ImportResultWithChunkCount>(
  importResult: T,
  logger?: Logger
): Promise<ImportResultWithEmbeddingReindex<T>> {
  const importedChunkCount = getImportedChunkCount(importResult);

  if (importedChunkCount === 0) {
    logInfo(logger, "No imported chunks; skipping embedding reindex.");
    return {
      ...importResult,
      embeddingReindex: null
    };
  }

  logInfo(logger, `Reindexing missing embeddings after import (${importedChunkCount} imported chunk(s)).`);
  const embeddingReindex = await reindexChunkEmbeddings({ all: false, batchSize: 10 });
  logInfo(logger, `Embedding reindex complete: ${embeddingReindex.updatedChunkCount} chunk(s) updated.`);

  return {
    ...importResult,
    embeddingReindex
  };
}

function getImportedChunkCount(importResult: ImportResultWithChunkCount) {
  return importResult.importedChunkCount ?? importResult.chunksImported ?? 0;
}

function logInfo(logger: Logger | undefined, message: string) {
  if (!logger) {
    return;
  }

  if (logger.info) {
    logger.info(message);
    return;
  }

  logger.log?.(message);
}
