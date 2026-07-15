import { access, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
import type { ImportDocumentsResponse } from "@truth-search/shared";
import { getDatabase } from "../db/client.js";
import { chunks, documents } from "../db/schema.js";
import {
  parseTjcSgBibleReadingProfile,
  TJC_SG_BIBLE_READING_SOURCE_LINE
} from "../ingestion/profiles/tjcSgBibleReadingProfile.js";
import { repositoryRoot, toRepositoryRelativePath } from "../ingestion/paths.js";

type SourceFile = {
  absolutePath: string;
  sourceFilePath: string;
  sourceFileName: string;
  sourceUrl: string | null;
  aiTranslationText: string | null;
};

type ImportOptions = {
  readingsDirectory?: string;
  logger?: {
    info?: (message: string) => void;
    log?: (message: string) => void;
    warn?: (message: string) => void;
  };
};

const TRANSLATIONS_DIRECTORY_NAME = "translations";
const TRANSLATION_FILE_EXTENSION = ".md";

export async function importTjcSgBibleReadings(options: ImportOptions = {}): Promise<ImportDocumentsResponse> {
  const logger = options.logger;
  const readingsDirectory = await resolveReadingsDirectory(options.readingsDirectory);
  const sourceFiles = await findSourceFiles(readingsDirectory);
  const importedDocuments: ImportDocumentsResponse["importedDocuments"] = [];
  const skippedFiles: ImportDocumentsResponse["skippedFiles"] = [];
  const { db } = getDatabase();

  for (const sourceFile of sourceFiles) {
    const rawHtml = await readFile(sourceFile.absolutePath, "utf8");
    const article = parseTjcSgBibleReadingProfile({
      rawHtml,
      sourceFileName: sourceFile.sourceFileName,
      sourceFilePath: sourceFile.sourceFilePath,
      sourceUrl: sourceFile.sourceUrl,
      aiTranslationText: sourceFile.aiTranslationText
    });
    const importableChunks = article.chunks.filter((chunk) => chunk.chunkText.trim().length > 0);

    if (importableChunks.length === 0) {
      skippedFiles.push({
        sourceFilePath: sourceFile.sourceFilePath,
        reason: "No importable tjc.sg Bible Reading article text found"
      });
      logWarning(logger, `Skipped ${sourceFile.sourceFilePath}: no importable tjc.sg Bible Reading article text found`);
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
          aiTranslationHeading: chunk.aiTranslationHeading,
          aiTranslationText: chunk.aiTranslationText,
          aiTranslationLanguage: chunk.aiTranslationLanguage,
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
    logInfo(logger, `Imported ${sourceFile.sourceFilePath}: ${importableChunks.length} chunk(s), ${TJC_SG_BIBLE_READING_SOURCE_LINE}`);
  }

  const importedChunkCount = importedDocuments.reduce((total, document) => total + document.chunkCount, 0);

  logInfo(
    logger,
    `tjc.sg Bible Reading import complete: ${importedDocuments.length} file(s), ${importedChunkCount} chunk(s), ${skippedFiles.length} skipped`
  );

  return {
    status: "ok",
    documentsDirectory: toRepositoryRelativePath(readingsDirectory),
    importedFileCount: importedDocuments.length,
    importedChunkCount,
    skippedFileCount: skippedFiles.length,
    importedDocuments,
    skippedFiles
  };
}

async function resolveReadingsDirectory(readingsDirectory?: string) {
  const candidates = [
    readingsDirectory,
    process.env.TJC_SG_BIBLE_READINGS_DIR,
    path.join(repositoryRoot, "data/raw-documents/tjc-sg-bible-readings")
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

  throw new Error("Could not find tjc.sg Bible Reading raw documents. Set TJC_SG_BIBLE_READINGS_DIR to the source folder.");
}

async function findSourceFiles(readingsDirectory: string) {
  const sourceFiles: SourceFile[] = [];
  const manifest = await readManifest(readingsDirectory);
  const translations = await readTranslationMarkdownFiles(readingsDirectory);

  async function walk(directory: string) {
    const entries = await readdir(directory, { withFileTypes: true });

    for (const entry of entries) {
      if (entry.name.startsWith(".")) {
        continue;
      }

      const absolutePath = path.join(directory, entry.name);

      if (entry.isDirectory()) {
        if (entry.name === TRANSLATIONS_DIRECTORY_NAME) {
          continue;
        }

        await walk(absolutePath);
        continue;
      }

      if (!entry.isFile() || path.extname(entry.name).toLowerCase() !== ".html") {
        continue;
      }

      const sourceFilePath = toRepositoryRelativePath(absolutePath);
      const sourceBaseName = path.basename(entry.name, path.extname(entry.name));
      sourceFiles.push({
        absolutePath,
        sourceFilePath,
        sourceFileName: entry.name,
        sourceUrl: manifest[sourceFilePath] ?? null,
        aiTranslationText: findTranslationForSourceBaseName(translations, sourceBaseName)
      });
    }
  }

  await walk(readingsDirectory);
  return sourceFiles.sort((left, right) => left.sourceFilePath.localeCompare(right.sourceFilePath));
}

async function readManifest(readingsDirectory: string): Promise<Record<string, string>> {
  const manifestPath = path.join(readingsDirectory, "manifest.json");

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

export async function readTranslationMarkdownFiles(readingsDirectory: string): Promise<Record<string, string>> {
  const translationsDirectory = path.join(readingsDirectory, TRANSLATIONS_DIRECTORY_NAME);

  try {
    const entries = await readdir(translationsDirectory, { withFileTypes: true });
    const translations = await Promise.all(
      entries
        .filter((entry) => entry.isFile() && path.extname(entry.name).toLowerCase() === TRANSLATION_FILE_EXTENSION)
        .map(async (entry) => {
          const text = (await readFile(path.join(translationsDirectory, entry.name), "utf8")).trim();
          const sourceBaseName = path.basename(entry.name, TRANSLATION_FILE_EXTENSION);
          return [sourceBaseName, text] as const;
        })
    );

    return Object.fromEntries(
      translations.filter(([, text]) => text.length > 0)
    );
  } catch {
    return {};
  }
}

export function findTranslationForSourceBaseName(translations: Record<string, string>, sourceBaseName: string) {
  return translations[sourceBaseName] ?? translations[sourceBaseName.replace(/-chinese$/i, "")] ?? null;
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
