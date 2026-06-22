import { access, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
import type { ImportDocumentsResponse } from "@truth-search/shared";
import { getDatabase } from "../db/client.js";
import { chunks, documents } from "../db/schema.js";
import { chunkText } from "./chunkText.js";

type SourceFile = {
  absolutePath: string;
  relativePath: string;
  fileName: string;
  extension: ".md" | ".txt";
};

type ImportOptions = {
  documentsDirectory?: string;
  logger?: {
    info?: (message: string) => void;
    log?: (message: string) => void;
    warn?: (message: string) => void;
  };
};

const SUPPORTED_EXTENSIONS = new Set([".md", ".txt"]);
const LOCAL_DOCUMENT_SOURCE_METADATA = {
  source_type: "local_document",
  source_name: "Local document",
  source_priority: "local"
} as const;

export async function importLocalDocuments(options: ImportOptions = {}): Promise<ImportDocumentsResponse> {
  const logger = options.logger;
  const documentsDirectory = await resolveDocumentsDirectory(options.documentsDirectory);
  const sourceFiles = await findSourceFiles(documentsDirectory);
  const importedDocuments: ImportDocumentsResponse["importedDocuments"] = [];
  const skippedFiles: ImportDocumentsResponse["skippedFiles"] = [];

  for (const sourceFile of sourceFiles) {
    const rawText = await readFile(sourceFile.absolutePath, "utf8");
    const textChunks = chunkText(rawText);

    if (textChunks.length === 0) {
      skippedFiles.push({
        sourceFilePath: sourceFile.relativePath,
        reason: "No importable text found"
      });
      logWarning(logger, `Skipped ${sourceFile.relativePath}: no importable text found`);
      continue;
    }

    const title = inferTitle(rawText, sourceFile);
    const description = textChunks[0]?.excerpt ?? null;
    const { db } = getDatabase();

    const importedDocument = await db.transaction(async (transaction) => {
      const [document] = await transaction
        .insert(documents)
        .values({
          title,
          sourceFileName: sourceFile.fileName,
          sourceFilePath: sourceFile.relativePath,
          documentType: sourceFile.extension.slice(1),
          description
        })
        .onConflictDoUpdate({
          target: documents.sourceFilePath,
          set: {
            title,
            sourceFileName: sourceFile.fileName,
            documentType: sourceFile.extension.slice(1),
            description,
            updatedAt: sql`now()`
          }
        })
        .returning();

      if (!document) {
        throw new Error(`Could not import ${sourceFile.relativePath}`);
      }

      await transaction.delete(chunks).where(eq(chunks.documentId, document.id));

      await transaction.insert(chunks).values(
        textChunks.map((chunk) => ({
          documentId: document.id,
          chunkIndex: chunk.chunkIndex,
          heading: chunk.heading,
          topic: chunk.topic,
          chunkText: chunk.text,
          excerpt: chunk.excerpt,
          metadata: {
            ...chunk.metadata,
            ...LOCAL_DOCUMENT_SOURCE_METADATA,
            sourceFilePath: sourceFile.relativePath,
            sourceFileName: sourceFile.fileName
          }
        }))
      );

      return {
        id: document.id,
        title: document.title,
        sourceFilePath: document.sourceFilePath,
        sourceFileName: document.sourceFileName,
        chunkCount: textChunks.length
      };
    });

    importedDocuments.push(importedDocument);
    logInfo(logger, `Imported ${sourceFile.relativePath}: ${textChunks.length} chunk(s)`);
  }

  const importedChunkCount = importedDocuments.reduce((total, document) => total + document.chunkCount, 0);

  logInfo(
    logger,
    `Document import complete: ${importedDocuments.length} file(s), ${importedChunkCount} chunk(s), ${skippedFiles.length} skipped`
  );

  return {
    status: "ok",
    documentsDirectory,
    importedFileCount: importedDocuments.length,
    importedChunkCount,
    skippedFileCount: skippedFiles.length,
    importedDocuments,
    skippedFiles
  };
}

async function resolveDocumentsDirectory(documentsDirectory?: string) {
  const candidates = [
    documentsDirectory,
    process.env.DOCUMENTS_DIR,
    path.resolve(process.cwd(), "data/documents"),
    path.resolve(process.cwd(), "../../data/documents")
  ].filter((candidate): candidate is string => Boolean(candidate));

  for (const candidate of candidates) {
    const absolutePath = path.resolve(candidate);

    try {
      await access(absolutePath);
      return absolutePath;
    } catch {
      // Try the next beginner-friendly default path.
    }
  }

  throw new Error("Could not find data/documents. Set DOCUMENTS_DIR to the source documents folder.");
}

async function findSourceFiles(documentsDirectory: string) {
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
        relativePath: path.relative(documentsDirectory, absolutePath),
        fileName: entry.name,
        extension: extension as ".md" | ".txt"
      });
    }
  }

  await walk(documentsDirectory);
  return sourceFiles.sort((left, right) => left.relativePath.localeCompare(right.relativePath));
}

function inferTitle(rawText: string, sourceFile: SourceFile) {
  const firstHeading = rawText.match(/^#{1,6}\s+(.+)$/m)?.[1]?.trim();

  if (firstHeading) {
    return stripMarkdownInline(firstHeading).slice(0, 240);
  }

  const firstMeaningfulParagraph = rawText
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.replace(/\s+/g, " ").trim())
    .find(Boolean);

  if (firstMeaningfulParagraph) {
    return stripMarkdownInline(firstMeaningfulParagraph).slice(0, 240);
  }

  return path.basename(sourceFile.fileName, sourceFile.extension);
}

function stripMarkdownInline(text: string) {
  return text
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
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
