import { access, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
import type { ImportDocumentsResponse } from "@truth-search/shared";
import { getDatabase } from "../db/client.js";
import { chunks, documents } from "../db/schema.js";
import {
  parseTjcBibleStudyGuideProfile,
  TJC_BIBLE_STUDY_GUIDE_SOURCE_METADATA
} from "../ingestion/profiles/tjcBibleStudyGuideProfile.js";
import { repositoryRoot, toRepositoryRelativePath } from "../ingestion/paths.js";

type ManifestPage = {
  order: number;
  title: string;
  url: string;
  fileName: string;
  sourceFilePath: string;
};

type GuideManifest = {
  source: string;
  guideTitle: string;
  guideUrl: string;
  pages: ManifestPage[];
};

type SourceFile = {
  absolutePath: string;
  sourceFilePath: string;
  sourceFileName: string;
  guideTitle: string | null;
  sourceUrl: string | null;
  order: number | null;
  title: string | null;
};

type ImportOptions = {
  guidesDirectory?: string;
  logger?: {
    info?: (message: string) => void;
    log?: (message: string) => void;
    warn?: (message: string) => void;
  };
};

export async function importTjcBibleStudyGuides(options: ImportOptions = {}): Promise<ImportDocumentsResponse> {
  const logger = options.logger;
  const guidesDirectory = await resolveGuidesDirectory(options.guidesDirectory);
  const sourceFiles = await findSourceFiles(guidesDirectory);
  const importedDocuments: ImportDocumentsResponse["importedDocuments"] = [];
  const skippedFiles: ImportDocumentsResponse["skippedFiles"] = [];
  const { db } = getDatabase();

  for (const sourceFile of sourceFiles) {
    if (shouldSkipIntroductoryPage(sourceFile)) {
      skippedFiles.push({
        sourceFilePath: sourceFile.sourceFilePath,
        reason: "Introductory Bible Study Guide page is intentionally not indexed"
      });
      continue;
    }

    const rawHtml = await readFile(sourceFile.absolutePath, "utf8");
    const guide = parseTjcBibleStudyGuideProfile({
      rawHtml,
      sourceFileName: sourceFile.sourceFileName,
      sourceFilePath: sourceFile.sourceFilePath,
      sourceUrl: sourceFile.sourceUrl,
      guideTitle: sourceFile.guideTitle,
      order: sourceFile.order
    });
    const importableChunks = guide.chunks.filter((chunk) => chunk.chunkText.trim().length > 0);

    if (importableChunks.length === 0) {
      skippedFiles.push({
        sourceFilePath: sourceFile.sourceFilePath,
        reason: "No importable Bible Study Guide content found"
      });
      logWarning(logger, `Skipped ${sourceFile.sourceFilePath}: no importable Bible Study Guide content found`);
      continue;
    }

    const importedDocument = await db.transaction(async (transaction) => {
      const [document] = await transaction
        .insert(documents)
        .values({
          title: guide.title,
          sourceFileName: guide.sourceFileName,
          sourceFilePath: guide.sourceFilePath,
          documentType: guide.documentType,
          description: guide.sourceLabel
        })
        .onConflictDoUpdate({
          target: documents.sourceFilePath,
          set: {
            title: guide.title,
            sourceFileName: guide.sourceFileName,
            documentType: guide.documentType,
            description: guide.sourceLabel,
            updatedAt: sql`now()`
          }
        })
        .returning();

      if (!document) {
        throw new Error(`Could not import ${guide.sourceFilePath}`);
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
      `Imported ${sourceFile.sourceFilePath}: ${importableChunks.length} chunk(s), ${TJC_BIBLE_STUDY_GUIDE_SOURCE_METADATA.source_name}`
    );
  }

  const importedChunkCount = importedDocuments.reduce((total, document) => total + document.chunkCount, 0);

  logInfo(
    logger,
    `TJC Bible Study Guide import complete: ${importedDocuments.length} file(s), ${importedChunkCount} chunk(s), ${skippedFiles.length} skipped`
  );

  return {
    status: "ok",
    documentsDirectory: toRepositoryRelativePath(guidesDirectory),
    importedFileCount: importedDocuments.length,
    importedChunkCount,
    skippedFileCount: skippedFiles.length,
    importedDocuments,
    skippedFiles
  };
}

async function resolveGuidesDirectory(guidesDirectory?: string) {
  const candidates = [
    guidesDirectory,
    process.env.TJC_BSG_GUIDES_DIR,
    path.join(repositoryRoot, "data/raw-documents/tjc-bsg-guides")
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

  throw new Error("Could not find TJC Bible Study Guide HTML files. Set TJC_BSG_GUIDES_DIR to the source folder.");
}

async function findSourceFiles(guidesDirectory: string) {
  const sourceFiles: SourceFile[] = [];

  async function walk(directory: string, manifest: GuideManifest | null) {
    const localManifest = (await readManifest(directory)) ?? manifest;
    const manifestPagesByFileName = new Map(localManifest?.pages.map((page) => [page.fileName, page]) ?? []);
    const entries = await readdir(directory, { withFileTypes: true });

    for (const entry of entries) {
      if (entry.name.startsWith(".")) {
        continue;
      }

      const absolutePath = path.join(directory, entry.name);

      if (entry.isDirectory()) {
        await walk(absolutePath, localManifest);
        continue;
      }

      if (!entry.isFile() || path.extname(entry.name).toLowerCase() !== ".html") {
        continue;
      }

      const manifestPage = manifestPagesByFileName.get(entry.name);

      sourceFiles.push({
        absolutePath,
        sourceFilePath: toRepositoryRelativePath(absolutePath),
        sourceFileName: entry.name,
        guideTitle: localManifest?.guideTitle ?? null,
        sourceUrl: manifestPage?.url ?? null,
        order: manifestPage?.order ?? null,
        title: manifestPage?.title ?? null
      });
    }
  }

  await walk(guidesDirectory, null);
  return sourceFiles.sort((left, right) => left.sourceFilePath.localeCompare(right.sourceFilePath));
}

async function readManifest(directory: string): Promise<GuideManifest | null> {
  try {
    return JSON.parse(await readFile(path.join(directory, "manifest.json"), "utf8")) as GuideManifest;
  } catch {
    return null;
  }
}

function shouldSkipIntroductoryPage(sourceFile: SourceFile) {
  if (sourceFile.order === 1 || sourceFile.order === 2) {
    return true;
  }

  const normalizedTitle = (sourceFile.title ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  return normalizedTitle === "suggestionsforbiblestudy" || normalizedTitle === "usingthisguide";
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
