import { readFile, writeFile } from "node:fs/promises";
import { eq, sql } from "drizzle-orm";
import { getDatabase } from "../db/client.js";
import { chunks, documents } from "../db/schema.js";
import {
  ensureProcessedDirectories,
  iaTrcResolutionsPaths,
  resolveFromRepositoryRoot,
  toRepositoryRelativePath,
  trcMeetingMinutesPaths
} from "../ingestion/paths.js";
import type { DocumentUnitChunk, IngestionReviewArtifact } from "../ingestion/types.js";

const TRC_SOURCE_METADATA = {
  source_type: "trc_minutes",
  source_name: "USGA TRC Meeting Minutes",
  source_priority: "regional_minutes"
} as const;

const IA_TRC_SOURCE_METADATA = {
  source_type: "ia_official",
  source_name: "IA TRC Resolutions",
  source_priority: "official"
} as const;

type Logger = {
  info?: (message: string) => void;
  log?: (message: string) => void;
  warn?: (message: string) => void;
};

export type ImportTrcMeetingMinutesOptions = {
  reviewJsonPath?: string;
  logger?: Logger;
};

export type ImportTrcMeetingMinutesResult = {
  status: "ok";
  document: {
    id: string;
    title: string;
    sourceFilePath: string;
    sourceFileName: string;
  };
  meetingsImported: number;
  chunksImported: number;
  chunksSkipped: number;
  profile: string;
  reviewJsonPath: string;
  parserStats: IngestionReviewArtifact["stats"];
};

export async function importTrcMeetingMinutes(
  options: ImportTrcMeetingMinutesOptions = {}
): Promise<ImportTrcMeetingMinutesResult> {
  const logger = options.logger;
  const reviewJsonPath = await resolveReviewJsonPath(options.reviewJsonPath);
  const review = await readReviewArtifact(reviewJsonPath);
  const importableChunks = review.units.flatMap((unit) => unit.chunks).filter((chunk) => chunk.chunkText.trim().length > 0);
  const totalChunkCount = review.units.reduce((count, unit) => count + unit.chunks.length, 0);
  const chunksSkipped = totalChunkCount - importableChunks.length;
  const description = createExcerpt(importableChunks[0]?.chunkText ?? review.documentName);
  const { db } = getDatabase();

  const importedDocument = await db.transaction(async (transaction) => {
    const [document] = await transaction
      .insert(documents)
      .values({
        title: review.documentName,
        sourceFileName: review.sourceFileName,
        sourceFilePath: review.sourcePdfPath,
        documentType: "pdf",
        description
      })
      .onConflictDoUpdate({
        target: documents.sourceFilePath,
        set: {
          title: review.documentName,
          sourceFileName: review.sourceFileName,
          documentType: "pdf",
          description,
          updatedAt: sql`now()`
        }
      })
      .returning();

    if (!document) {
      throw new Error(`Could not import ${review.sourcePdfPath}`);
    }

    await transaction.delete(chunks).where(eq(chunks.documentId, document.id));

    if (importableChunks.length > 0) {
      await transaction.insert(chunks).values(
        importableChunks.map((chunk, index) => ({
          documentId: document.id,
          chunkIndex: index,
          heading: chunk.heading,
          topic: chunk.topic,
          chunkText: chunk.chunkText,
          excerpt: chunk.excerpt,
          metadata: {
            ...sourceMetadataForProfile(review.profile),
            ...chunk.metadata
          }
        }))
      );
    }

    return {
      id: document.id,
      title: document.title,
      sourceFilePath: document.sourceFilePath,
      sourceFileName: document.sourceFileName
    };
  });

  await writeImportedMarker(review, importedDocument, reviewJsonPath);

  logInfo(logger, `Document imported: ${importedDocument.sourceFilePath}`);
  logInfo(logger, `Meetings imported: ${review.stats.meetingsDetected}`);
  logInfo(logger, `Chunks imported: ${importableChunks.length}`);
  logInfo(logger, `Chunks skipped: ${chunksSkipped}`);

  return {
    status: "ok",
    document: importedDocument,
    meetingsImported: review.stats.meetingsDetected,
    chunksImported: importableChunks.length,
    chunksSkipped,
    profile: review.profile,
    reviewJsonPath: toRepositoryRelativePath(reviewJsonPath),
    parserStats: review.stats
  };
}

async function resolveReviewJsonPath(reviewJsonPath?: string) {
  if (reviewJsonPath) {
    return resolveFromRepositoryRoot(reviewJsonPath);
  }

  try {
    await readFile(trcMeetingMinutesPaths.approvedJsonPath, "utf8");
    return trcMeetingMinutesPaths.approvedJsonPath;
  } catch {
    return trcMeetingMinutesPaths.reviewJsonPath;
  }
}

async function readReviewArtifact(reviewJsonPath: string) {
  const review = JSON.parse(await readFile(reviewJsonPath, "utf8")) as IngestionReviewArtifact;

  if (review.profile !== "trc_meeting_minutes" && review.profile !== "ia_trc_resolutions") {
    throw new Error(`Unsupported ingestion profile for approved import: ${review.profile}`);
  }

  validateReviewChunks(review.units.flatMap((unit) => unit.chunks));
  return review;
}

function validateReviewChunks(chunksToImport: DocumentUnitChunk[]) {
  for (const chunk of chunksToImport) {
    if (chunk.metadata.profile !== "trc_meeting_minutes" && chunk.metadata.profile !== "ia_trc_resolutions") {
      throw new Error(`Unsupported chunk profile: ${chunk.metadata.profile}`);
    }

    if (chunk.metadata.unit_type !== "proposal" && chunk.metadata.unit_type !== "resolution") {
      throw new Error(`Unsupported TRC unit type: ${chunk.metadata.unit_type}`);
    }
  }
}

async function writeImportedMarker(
  review: IngestionReviewArtifact,
  document: ImportTrcMeetingMinutesResult["document"],
  reviewJsonPath: string
) {
  await ensureProcessedDirectories();
  await writeFile(
    importedMarkerPathForProfile(review.profile),
    `${JSON.stringify(
      {
        importedAt: new Date().toISOString(),
        profile: review.profile,
        reviewJsonPath: toRepositoryRelativePath(reviewJsonPath),
        document,
        stats: review.stats
      },
      null,
      2
    )}\n`,
    "utf8"
  );
}

function importedMarkerPathForProfile(profile: IngestionReviewArtifact["profile"]) {
  if (profile === "ia_trc_resolutions") {
    return iaTrcResolutionsPaths.importedJsonPath;
  }

  return trcMeetingMinutesPaths.importedJsonPath;
}

function sourceMetadataForProfile(profile: IngestionReviewArtifact["profile"]) {
  if (profile === "ia_trc_resolutions") {
    return IA_TRC_SOURCE_METADATA;
  }

  return TRC_SOURCE_METADATA;
}

function createExcerpt(text: string) {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const excerpt = words.slice(0, 45).join(" ");
  return words.length > 45 ? `${excerpt}...` : excerpt;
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
