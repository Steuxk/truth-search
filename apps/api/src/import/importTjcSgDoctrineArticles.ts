import { access, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
import type { ImportDocumentsResponse } from "@truth-search/shared";
import { getDatabase } from "../db/client.js";
import { chunks, documents } from "../db/schema.js";
import {
  parseTjcSgDoctrineArticleProfile,
  TJC_SG_DOCTRINE_ARTICLE_SOURCE_LINE
} from "../ingestion/profiles/tjcSgDoctrineArticleProfile.js";
import { repositoryRoot, toRepositoryRelativePath } from "../ingestion/paths.js";

type SourceFile = {
  absolutePath: string;
  sourceFilePath: string;
  sourceFileName: string;
  sourceUrl: string | null;
};

type ImportOptions = {
  articlesDirectory?: string;
  logger?: {
    info?: (message: string) => void;
    log?: (message: string) => void;
    warn?: (message: string) => void;
  };
};

export async function importTjcSgDoctrineArticles(options: ImportOptions = {}): Promise<ImportDocumentsResponse> {
  const logger = options.logger;
  const articlesDirectory = await resolveArticlesDirectory(options.articlesDirectory);
  const sourceFiles = await findSourceFiles(articlesDirectory);
  const importedDocuments: ImportDocumentsResponse["importedDocuments"] = [];
  const skippedFiles: ImportDocumentsResponse["skippedFiles"] = [];
  const { db } = getDatabase();

  for (const sourceFile of sourceFiles) {
    const rawHtml = await readFile(sourceFile.absolutePath, "utf8");
    const article = parseTjcSgDoctrineArticleProfile({
      rawHtml,
      sourceFileName: sourceFile.sourceFileName,
      sourceFilePath: sourceFile.sourceFilePath,
      sourceUrl: sourceFile.sourceUrl
    });
    const importableChunks = article.chunks.filter((chunk) => chunk.chunkText.trim().length > 0);

    if (importableChunks.length === 0) {
      skippedFiles.push({
        sourceFilePath: sourceFile.sourceFilePath,
        reason: "No importable tjc.sg Doctrine article text found"
      });
      logWarning(logger, `Skipped ${sourceFile.sourceFilePath}: no importable tjc.sg Doctrine article text found`);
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
          date: article.date,
          description: importableChunks[0]?.excerpt ?? article.title
        })
        .onConflictDoUpdate({
          target: documents.sourceFilePath,
          set: {
            title: article.title,
            sourceFileName: article.sourceFileName,
            documentType: article.documentType,
            date: article.date,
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
    logInfo(logger, `Imported ${sourceFile.sourceFilePath}: ${importableChunks.length} chunk(s), ${TJC_SG_DOCTRINE_ARTICLE_SOURCE_LINE}`);
  }

  const importedChunkCount = importedDocuments.reduce((total, document) => total + document.chunkCount, 0);

  logInfo(
    logger,
    `tjc.sg Doctrine import complete: ${importedDocuments.length} file(s), ${importedChunkCount} chunk(s), ${skippedFiles.length} skipped`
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
    process.env.TJC_SG_DOCTRINE_ARTICLES_DIR,
    path.join(repositoryRoot, "data/raw-documents/tjc-sg-doctrine-articles")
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

  throw new Error("Could not find tjc.sg Doctrine raw documents. Set TJC_SG_DOCTRINE_ARTICLES_DIR to the source folder.");
}

async function findSourceFiles(articlesDirectory: string) {
  const sourceFiles: SourceFile[] = [];
  const manifest = await readManifest(articlesDirectory);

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

      if (!entry.isFile() || path.extname(entry.name).toLowerCase() !== ".html") {
        continue;
      }

      const sourceFilePath = toRepositoryRelativePath(absolutePath);
      sourceFiles.push({
        absolutePath,
        sourceFilePath,
        sourceFileName: entry.name,
        sourceUrl: manifest[sourceFilePath] ?? null
      });
    }
  }

  await walk(articlesDirectory);
  return sourceFiles.sort((left, right) => left.sourceFilePath.localeCompare(right.sourceFilePath));
}

async function readManifest(articlesDirectory: string): Promise<Record<string, string>> {
  const manifestPath = path.join(articlesDirectory, "manifest.json");

  try {
    const manifest = JSON.parse(await readFile(manifestPath, "utf8")) as {
      pages?: Array<{ sourceFilePath?: string; url?: string }>;
    };
    return Object.fromEntries(
      (manifest.pages ?? [])
        .filter((page): page is { sourceFilePath: string; url: string } => Boolean(page.sourceFilePath && page.url))
        .map((page) => [page.sourceFilePath, page.url])
    );
  } catch {
    return {};
  }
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
