import { access, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
import type { ImportDocumentsResponse } from "@truth-search/shared";
import { getDatabase } from "../db/client.js";
import { chunks, documents } from "../db/schema.js";
import {
  parseProverbsNotesProfile,
  PROVERBS_NOTES_SOURCE_LABEL,
  PROVERBS_NOTES_SOURCE_URL
} from "../ingestion/profiles/proverbsNotesProfile.js";
import { repositoryRoot, toRepositoryRelativePath } from "../ingestion/paths.js";

type ImportOptions = {
  sourceMarkdownPath?: string;
  logger?: {
    info?: (message: string) => void;
    log?: (message: string) => void;
  };
};

const DEFAULT_SOURCE_PATH = path.join(repositoryRoot, "data/raw-documents/proverbs-notes/Proverbs.md");
const TRANSLATION_FILE_PATTERN = /^proverbs-chapter-(\d+)\.md$/i;

export async function importProverbsNotes(options: ImportOptions = {}): Promise<ImportDocumentsResponse> {
  const sourceMarkdownPath = await resolveSourceMarkdownPath(options.sourceMarkdownPath);
  const sourceDirectory = path.dirname(sourceMarkdownPath);
  const sourceFileName = path.basename(sourceMarkdownPath);
  const sourceFilePath = toRepositoryRelativePath(sourceMarkdownPath);
  const translations = await readProverbsNoteTranslations(sourceDirectory);
  const rawMarkdown = await readFile(sourceMarkdownPath, "utf8");
  const parsed = parseProverbsNotesProfile({
    rawMarkdown,
    sourceFileName,
    sourceFilePath,
    sourceUrl: PROVERBS_NOTES_SOURCE_URL,
    translations
  });
  const { db } = getDatabase();

  const importedDocument = await db.transaction(async (transaction) => {
    const [document] = await transaction
      .insert(documents)
      .values({
        title: parsed.title,
        sourceFileName: parsed.sourceFileName,
        sourceFilePath: parsed.sourceFilePath,
        documentType: parsed.documentType,
        description: "Chinese notes on Proverbs chapters 5-31, excluding chapter 17, with one searchable result per chapter."
      })
      .onConflictDoUpdate({
        target: documents.sourceFilePath,
        set: {
          title: parsed.title,
          sourceFileName: parsed.sourceFileName,
          documentType: parsed.documentType,
          description: "Chinese notes on Proverbs chapters 5-31, excluding chapter 17, with one searchable result per chapter.",
          updatedAt: sql`now()`
        }
      })
      .returning();

    if (!document) {
      throw new Error(`Could not import ${parsed.sourceFilePath}`);
    }

    await transaction.delete(chunks).where(eq(chunks.documentId, document.id));
    await transaction.insert(chunks).values(
      parsed.chunks.map((chunk) => ({
        documentId: document.id,
        chunkIndex: chunk.chunkIndex,
        heading: chunk.heading,
        topic: chunk.topic,
        chunkText: chunk.chunkText,
        aiTranslationHeading: chunk.aiTranslationHeading,
        aiTranslationText: chunk.aiTranslationText,
        aiTranslationLanguage: chunk.aiTranslationLanguage,
        excerpt: chunk.excerpt,
        bibleReferences: [chunk.topic],
        metadata: chunk.metadata
      }))
    );

    return {
      id: document.id,
      title: document.title,
      sourceFilePath: document.sourceFilePath,
      sourceFileName: document.sourceFileName,
      chunkCount: parsed.chunks.length
    };
  });

  logInfo(
    options.logger,
    `Imported ${sourceFilePath}: ${importedDocument.chunkCount} chapter chunk(s), ${PROVERBS_NOTES_SOURCE_LABEL}`
  );

  return {
    status: "ok",
    documentsDirectory: toRepositoryRelativePath(sourceDirectory),
    importedFileCount: 1,
    importedChunkCount: importedDocument.chunkCount,
    skippedFileCount: 0,
    importedDocuments: [importedDocument],
    skippedFiles: []
  };
}

async function resolveSourceMarkdownPath(sourceMarkdownPath?: string) {
  const candidate = path.resolve(
    sourceMarkdownPath ?? process.env.PROVERBS_NOTES_MARKDOWN_PATH ?? DEFAULT_SOURCE_PATH
  );

  try {
    await access(candidate);
    return candidate;
  } catch {
    throw new Error(
      `Could not find the Proverbs notes Markdown file at ${candidate}. Set PROVERBS_NOTES_MARKDOWN_PATH to override it.`
    );
  }
}

export async function readProverbsNoteTranslations(sourceDirectory: string): Promise<Partial<Record<number, string>>> {
  const translationsDirectory = path.join(sourceDirectory, "translations");

  try {
    const entries = await readdir(translationsDirectory, { withFileTypes: true });
    const translations = await Promise.all(
      entries
        .filter((entry) => entry.isFile() && TRANSLATION_FILE_PATTERN.test(entry.name))
        .map(async (entry) => {
          const chapter = Number(TRANSLATION_FILE_PATTERN.exec(entry.name)?.[1]);
          const text = (await readFile(path.join(translationsDirectory, entry.name), "utf8")).trim();
          return [chapter, text] as const;
        })
    );

    return Object.fromEntries(translations.filter(([chapter, text]) => chapter >= 5 && chapter <= 31 && text.length > 0));
  } catch {
    return {};
  }
}

function logInfo(logger: ImportOptions["logger"], message: string) {
  if (logger?.info) {
    logger.info(message);
    return;
  }

  logger?.log?.(message);
}
