import { access, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
import type { ImportDocumentsResponse } from "@truth-search/shared";
import { getDatabase } from "../db/client.js";
import { chunks, documents } from "../db/schema.js";
import {
  parseTjcOrgArticleProfile,
  TJC_ORG_SOURCE_METADATA,
} from "../ingestion/profiles/tjcOrgArticleProfile.js";
import { repositoryRoot, toRepositoryRelativePath } from "../ingestion/paths.js";

type SourceFile = {
  absolutePath: string;
  sourceFilePath: string;
  sourceFileName: string;
  extension: ".md" | ".txt" | ".html" | ".htm";
};

type ImportOptions = {
  articlesDirectory?: string;
  logger?: {
    info?: (message: string) => void;
    log?: (message: string) => void;
    warn?: (message: string) => void;
  };
};

const SUPPORTED_EXTENSIONS = new Set([".md", ".txt", ".html", ".htm"]);

export async function importTjcOrgArticles(options: ImportOptions = {}): Promise<ImportDocumentsResponse> {
  const logger = options.logger;
  const articlesDirectory = await resolveArticlesDirectory(options.articlesDirectory);
  const sourceFiles = await findSourceFiles(articlesDirectory);
  const importedDocuments: ImportDocumentsResponse["importedDocuments"] = [];
  const skippedFiles: ImportDocumentsResponse["skippedFiles"] = [];
  const { db } = getDatabase();

  for (const sourceFile of sourceFiles) {
    const rawText = await readFile(sourceFile.absolutePath, "utf8");
    const article = parseTjcOrgArticleProfile({
      rawText,
      sourceFileName: sourceFile.sourceFileName,
      sourceFilePath: sourceFile.sourceFilePath,
      extension: sourceFile.extension
    });
    const importableChunks = article.chunks.filter((chunk) => chunk.chunkText.trim().length > 0);

    if (importableChunks.length === 0) {
      skippedFiles.push({
        sourceFilePath: sourceFile.sourceFilePath,
        reason: "No importable article text found"
      });
      logWarning(logger, `Skipped ${sourceFile.sourceFilePath}: no importable article text found`);
      continue;
    }

    const importedDocument = await db.transaction(async (transaction) => {
      const [document] = await transaction
        .insert(documents)
        .values({
          title: article.title,
          sourceFileName: article.sourceFileName,
          sourceFilePath: article.sourceFilePath,
          documentType: article.documentType,
          description: importableChunks[0]?.excerpt ?? article.title
        })
        .onConflictDoUpdate({
          target: documents.sourceFilePath,
          set: {
            title: article.title,
            sourceFileName: article.sourceFileName,
            documentType: article.documentType,
            description: importableChunks[0]?.excerpt ?? article.title,
            updatedAt: sql`now()`
          }
        })
        .returning();

      if (!document) {
        throw new Error(`Could not import ${article.sourceFilePath}`);
      }

      await transaction.delete(chunks).where(eq(chunks.documentId, document.id));
      await transaction.insert(chunks).values(
        importableChunks.map((chunk, index) => ({
          documentId: document.id,
          chunkIndex: index,
          heading: chunk.heading,
          topic: chunk.topic,
          chunkText: chunk.chunkText,
          excerpt: chunk.excerpt,
          metadata: chunk.metadata
        }))
      );

      return {
        id: document.id,
        title: document.title,
        sourceFilePath: document.sourceFilePath,
        sourceFileName: document.sourceFileName,
        chunkCount: importableChunks.length
      };
    });

    importedDocuments.push(importedDocument);
    logInfo(
      logger,
      `Imported ${sourceFile.sourceFilePath}: ${importableChunks.length} chunk(s), ${TJC_ORG_SOURCE_METADATA.source_name}`
    );
  }

  const importedChunkCount = importedDocuments.reduce((total, document) => total + document.chunkCount, 0);

  logInfo(
    logger,
    `TJC.org article import complete: ${importedDocuments.length} file(s), ${importedChunkCount} chunk(s), ${skippedFiles.length} skipped`
  );

  return {
    status: "ok",
    documentsDirectory: toRepositoryRelativePath(articlesDirectory),
    importedFileCount: importedDocuments.length,
    importedChunkCount,
    skippedFileCount: skippedFiles.length,
    importedDocuments,
    skippedFiles
  };
}

async function resolveArticlesDirectory(articlesDirectory?: string) {
  const candidates = [
    articlesDirectory,
    process.env.TJC_ORG_ARTICLES_DIR,
    path.join(repositoryRoot, "data/raw-documents/IA website materials")
  ].filter((candidate): candidate is string => Boolean(candidate));

  for (const candidate of candidates) {
    const absolutePath = path.resolve(candidate);

    try {
      await access(absolutePath);
      return absolutePath;
    } catch {
      // Try the next source location.
    }
  }

  throw new Error("Could not find IA website materials. Set TJC_ORG_ARTICLES_DIR to the source folder.");
}

async function findSourceFiles(articlesDirectory: string) {
  const sourceFiles: SourceFile[] = [];

  async function walk(directory: string) {
    const entries = await readdir(directory, { withFileTypes: true });

    for (const entry of entries) {
      if (entry.name.startsWith(".")) {
        continue;
      }

      const absolutePath = path.join(directory, entry.name);

      if (entry.isDirectory()) {
        await walk(absolutePath);
        continue;
      }

      if (!entry.isFile()) {
        continue;
      }

      const extension = path.extname(entry.name).toLowerCase();

      if (!SUPPORTED_EXTENSIONS.has(extension)) {
        continue;
      }

      sourceFiles.push({
        absolutePath,
        sourceFilePath: toRepositoryRelativePath(absolutePath),
        sourceFileName: entry.name,
        extension: extension as SourceFile["extension"]
      });
    }
  }

  await walk(articlesDirectory);
  return sourceFiles.sort((left, right) => left.sourceFilePath.localeCompare(right.sourceFilePath));
}

function logInfo(logger: ImportOptions["logger"], message: string) {
  if (!logger) {
    return;
  }

  if (logger.info) {
    logger.info(message);
    return;
  }

  logger.log?.(message);
}

function logWarning(logger: ImportOptions["logger"], message: string) {
  if (!logger) {
    return;
  }

  logger.warn?.(message);
}
