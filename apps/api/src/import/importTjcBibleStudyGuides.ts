import { access, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
import type { BibleBookIntroduction, BibleStudyGuideTopic, ImportDocumentsResponse } from "@truth-search/shared";
import { getDatabase } from "../db/client.js";
import { chunks, documents } from "../db/schema.js";
import {
  mergeBibleBookIntroductions,
  mergeBibleStudyGuideTopics,
  parseTjcBibleStudyGuideProfile,
  TJC_BIBLE_STUDY_GUIDE_PROFILE,
  TJC_BIBLE_STUDY_GUIDE_SOURCE_METADATA,
  type TjcBibleStudyGuideDocument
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
  const bookIntroductions: BibleBookIntroduction[] = [];
  const guideTopics: BibleStudyGuideTopic[] = [];
  const parsedGuides: TjcBibleStudyGuideDocument[] = [];
  const { db } = getDatabase();

  for (const sourceFile of sourceFiles) {
    const rawHtml = await readFile(sourceFile.absolutePath, "utf8");
    const guide = parseTjcBibleStudyGuideProfile({
      rawHtml,
      sourceFileName: sourceFile.sourceFileName,
      sourceFilePath: sourceFile.sourceFilePath,
      sourceUrl: sourceFile.sourceUrl,
      guideTitle: sourceFile.guideTitle,
      order: sourceFile.order
    });
    parsedGuides.push(guide);
    if (guide.bookIntroduction) {
      bookIntroductions.push(guide.bookIntroduction);
    }
    guideTopics.push(...guide.guideTopics);

    if (shouldSkipIntroductoryPage(sourceFile)) {
      skippedFiles.push({
        sourceFilePath: sourceFile.sourceFilePath,
        reason: "Introductory Bible Study Guide page is intentionally not indexed as ordinary search content"
      });
      continue;
    }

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

  bookIntroductions.push(...createCombinedJohnBookIntroductions(bookIntroductions, parsedGuides));

  for (const introduction of mergeBibleBookIntroductions(bookIntroductions)) {
    const importedDocument = await importBookIntroduction(introduction);
    importedDocuments.push(importedDocument);
    logInfo(logger, `Imported ${introduction.bibleBook} book introduction metadata`);
  }

  const topicsByBook = groupGuideTopicsByBook(mergeBibleStudyGuideTopics(guideTopics));
  for (const [bibleBook, topics] of topicsByBook) {
    const importedDocument = await importGuideTopics(bibleBook, topics);
    importedDocuments.push(importedDocument);
    logInfo(logger, `Imported ${topics.length} ${bibleBook} Bible Study Guide topic metadata chunk(s)`);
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

async function importGuideTopics(
  bibleBook: string,
  topics: BibleStudyGuideTopic[]
): Promise<ImportDocumentsResponse["importedDocuments"][number]> {
  const { db } = getDatabase();
  const sourceFilePath = `guide-topics/${slugify(bibleBook)}.json`;

  return db.transaction(async (transaction) => {
    const [document] = await transaction
      .insert(documents)
      .values({
        title: `${bibleBook} Bible Study Guide Topics`,
        sourceFileName: `${slugify(bibleBook)}-guide-topics.json`,
        sourceFilePath,
        documentType: "bible_study_guide_topics",
        description: `Bible study guide topics for ${bibleBook}`
      })
      .onConflictDoUpdate({
        target: documents.sourceFilePath,
        set: {
          title: `${bibleBook} Bible Study Guide Topics`,
          sourceFileName: `${slugify(bibleBook)}-guide-topics.json`,
          documentType: "bible_study_guide_topics",
          description: `Bible study guide topics for ${bibleBook}`,
          updatedAt: sql`now()`
        }
      })
      .returning();

    if (!document) {
      throw new Error(`Could not import ${bibleBook} guide topics`);
    }

    await transaction.delete(chunks).where(eq(chunks.documentId, document.id));
    await transaction.insert(chunks).values(
      topics.map((topic, index) => ({
        documentId: document.id,
        chunkIndex: index,
        heading: topic.topicTitle,
        topic: "Bible Study Guide topic",
        chunkText: `${topic.topicTitle}\n${topic.passageLabel}`,
        excerpt: topic.passageLabel,
        metadata: {
          profile: TJC_BIBLE_STUDY_GUIDE_PROFILE,
          ...TJC_BIBLE_STUDY_GUIDE_SOURCE_METADATA,
          content_type: "guide_topic",
          unit_type: "guide_topic",
          unit_id: topic.id,
          stable_chunk_id: topic.id,
          bible_book: topic.bibleBook,
          topic_title: topic.topicTitle,
          passage_start_chapter: topic.passageStartChapter,
          passage_start_verse: topic.passageStartVerse,
          passage_end_chapter: topic.passageEndChapter,
          passage_end_verse: topic.passageEndVerse,
          passage_label: topic.passageLabel,
          source_label: topic.sourceLabel,
          source_file_name: topic.sourceFileName,
          source_url: topic.sourceUrl,
          order_index: topic.orderIndex
        }
      }))
    );

    return {
      id: document.id,
      title: document.title,
      sourceFilePath: document.sourceFilePath,
      sourceFileName: document.sourceFileName,
      chunkCount: topics.length
    };
  });
}

async function importBookIntroduction(introduction: BibleBookIntroduction): Promise<ImportDocumentsResponse["importedDocuments"][number]> {
  const { db } = getDatabase();
  const sourceFilePath = `book-introductions/${slugify(introduction.bibleBook)}.json`;
  const chunkText = formatBookIntroductionText(introduction);

  return db.transaction(async (transaction) => {
    const [document] = await transaction
      .insert(documents)
      .values({
        title: `${introduction.bibleBook} Book Introduction`,
        sourceFileName: introduction.sourceFileName,
        sourceFilePath,
        documentType: "bible_book_introduction",
        description: introduction.sourceLabel
      })
      .onConflictDoUpdate({
        target: documents.sourceFilePath,
        set: {
          title: `${introduction.bibleBook} Book Introduction`,
          sourceFileName: introduction.sourceFileName,
          documentType: "bible_book_introduction",
          description: introduction.sourceLabel,
          updatedAt: sql`now()`
        }
      })
      .returning();

    if (!document) {
      throw new Error(`Could not import ${introduction.bibleBook} book introduction`);
    }

    await transaction.delete(chunks).where(eq(chunks.documentId, document.id));
    await transaction.insert(chunks).values({
      documentId: document.id,
      chunkIndex: 0,
      heading: `${introduction.bibleBook} Book Introduction`,
      topic: "Book introduction",
      chunkText,
      excerpt: introduction.purpose ?? introduction.author ?? `Book introduction for ${introduction.bibleBook}`,
      metadata: {
        profile: TJC_BIBLE_STUDY_GUIDE_PROFILE,
        ...TJC_BIBLE_STUDY_GUIDE_SOURCE_METADATA,
        content_type: "book_introduction",
        unit_type: "book_introduction",
        bible_book: introduction.bibleBook,
        author: introduction.author,
        recipients: introduction.recipients,
        date: introduction.date,
        purpose: introduction.purpose,
        setting: introduction.setting,
        unique_characteristics: introduction.uniqueCharacteristics,
        central_verse: introduction.centralVerse,
        survey: introduction.survey,
        source_label: introduction.sourceLabel,
        source_file_name: introduction.sourceFileName,
        source_url: introduction.sourceUrl
      }
    });

    return {
      id: document.id,
      title: document.title,
      sourceFilePath: document.sourceFilePath,
      sourceFileName: document.sourceFileName,
      chunkCount: 1
    };
  });
}

function formatBookIntroductionText(introduction: BibleBookIntroduction) {
  return [
    ["Author", introduction.author],
    ["Recipients", introduction.recipients],
    ["Date", introduction.date],
    ["Purpose", introduction.purpose],
    ["Setting", introduction.setting],
    ["Unique Characteristics", introduction.uniqueCharacteristics],
    ["Central Verse", introduction.centralVerse],
    ["Survey", introduction.survey]
  ]
    .filter((entry): entry is [string, string] => Boolean(entry[1]))
    .map(([label, text]) => `${label}\n${text}`)
    .join("\n\n");
}

function createCombinedJohnBookIntroductions(
  introductions: BibleBookIntroduction[],
  guides: TjcBibleStudyGuideDocument[]
): BibleBookIntroduction[] {
  const base = introductions.find((introduction) => introduction.bibleBook === "1 John");

  if (!base || !isCombinedJohnGuide(guides)) {
    return [];
  }

  return ["2 John", "3 John"].flatMap((bibleBook) => {
    const guide = guides.find((candidate) => candidate.bibleBook === bibleBook && candidate.lessonSetting);

    if (!guide?.lessonSetting) {
      return [];
    }

    return [
      {
        bibleBook,
        author: base.author,
        recipients: base.recipients,
        date: base.date,
        purpose: base.purpose,
        setting: guide.lessonSetting,
        uniqueCharacteristics: null,
        centralVerse: null,
        survey: null,
        sourceLabel: `Bible study guide, ${bibleBook}`,
        sourceFileName: guide.sourceFileName,
        sourceUrl: guide.sourceUrl
      }
    ];
  });
}

function isCombinedJohnGuide(guides: TjcBibleStudyGuideDocument[]) {
  return guides.some((guide) => guide.guideTitle === "1, 2, 3 John");
}

function groupGuideTopicsByBook(topics: BibleStudyGuideTopic[]) {
  const byBook = new Map<string, BibleStudyGuideTopic[]>();

  for (const topic of topics) {
    const bookTopics = byBook.get(topic.bibleBook) ?? [];
    bookTopics.push(topic);
    byBook.set(topic.bibleBook, bookTopics);
  }

  return [...byBook.entries()].sort((left, right) => left[0].localeCompare(right[0]));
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

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
