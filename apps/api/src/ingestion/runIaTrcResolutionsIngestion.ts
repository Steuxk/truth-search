import { copyFile, readFile, writeFile } from "node:fs/promises";
import {
  ensureProcessedDirectories,
  iaTrcResolutionsPaths,
  toRepositoryRelativePath
} from "./paths.js";
import {
  formatIaTrcResolutionsReviewMarkdown,
  IA_TRC_RESOLUTIONS_PROFILE,
  parseIaTrcResolutionsProfile
} from "./profiles/iaTrcResolutionsProfile.js";

type Stage = "extract" | "parse" | "review" | "ingest";

const stage = parseStage(process.argv[2] ?? "ingest");

try {
  await ensureProcessedDirectories();

  if (stage === "extract") {
    await runExtractStage();
  } else if (stage === "parse") {
    await runParseStage();
  } else if (stage === "review") {
    await runReviewStage();
  } else {
    await runExtractStage();
    await runCleanStage();
    await runParseStage();
    await runReviewStage();
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}

async function runExtractStage() {
  await copyFile(iaTrcResolutionsPaths.legacyExtractedTextPath, iaTrcResolutionsPaths.extractedTextPath);
  console.log(
    JSON.stringify(
      {
        status: "ok",
        stage: "extract",
        profile: IA_TRC_RESOLUTIONS_PROFILE,
        source: toRepositoryRelativePath(iaTrcResolutionsPaths.legacyExtractedTextPath),
        output: toRepositoryRelativePath(iaTrcResolutionsPaths.extractedTextPath)
      },
      null,
      2
    )
  );
}

async function runCleanStage() {
  const extractedText = await readFile(iaTrcResolutionsPaths.extractedTextPath, "utf8");
  const cleanedText = cleanExtractedText(extractedText);
  await writeFile(iaTrcResolutionsPaths.cleanedTextPath, cleanedText, "utf8");
}

async function runParseStage() {
  await ensureCleanedTextExists();
  const { parsedDocument } = await parseCurrentCleanedText();

  await writeFile(
    iaTrcResolutionsPaths.parsedSectionsPath,
    `${JSON.stringify(
      {
        profile: IA_TRC_RESOLUTIONS_PROFILE,
        sourcePdfPath: iaTrcResolutionsPaths.sourcePdfPath,
        extractedTextPath: toRepositoryRelativePath(iaTrcResolutionsPaths.cleanedTextPath),
        stats: parsedDocument.stats,
        sections: parsedDocument.sections.map((section) => ({
          sectionIndex: section.sectionIndex,
          section_id: section.section_id,
          section_title: section.section_title,
          pageStart: section.pageStart,
          pageEnd: section.pageEnd,
          resolutionCount: section.resolutions.length,
          resolutions: section.resolutions.map((resolution) => ({
            resolutionIndex: resolution.resolutionIndex,
            resolutionLocalIndex: resolution.resolutionLocalIndex,
            resolution_id: resolution.resolution_id,
            resolution_title: resolution.resolution_title,
            source_reference: resolution.source_reference,
            pageStart: resolution.pageStart,
            pageEnd: resolution.pageEnd,
            hasResolution: resolution.hasResolution
          }))
        }))
      },
      null,
      2
    )}\n`,
    "utf8"
  );

  await writeFile(
    iaTrcResolutionsPaths.parsedResolutionsPath,
    `${JSON.stringify(
      {
        profile: IA_TRC_RESOLUTIONS_PROFILE,
        sourcePdfPath: iaTrcResolutionsPaths.sourcePdfPath,
        extractedTextPath: toRepositoryRelativePath(iaTrcResolutionsPaths.cleanedTextPath),
        stats: parsedDocument.stats,
        resolutions: parsedDocument.resolutions
      },
      null,
      2
    )}\n`,
    "utf8"
  );

  console.log(
    JSON.stringify(
      {
        status: "ok",
        stage: "parse",
        profile: IA_TRC_RESOLUTIONS_PROFILE,
        parsedSectionsPath: toRepositoryRelativePath(iaTrcResolutionsPaths.parsedSectionsPath),
        parsedResolutionsPath: toRepositoryRelativePath(iaTrcResolutionsPaths.parsedResolutionsPath),
        stats: parsedDocument.stats
      },
      null,
      2
    )
  );
}

async function runReviewStage() {
  await ensureCleanedTextExists();
  const { review } = await parseCurrentCleanedText();

  await writeFile(iaTrcResolutionsPaths.reviewJsonPath, `${JSON.stringify(review, null, 2)}\n`, "utf8");
  await writeFile(iaTrcResolutionsPaths.reviewMarkdownPath, formatIaTrcResolutionsReviewMarkdown(review), "utf8");

  console.log(
    JSON.stringify(
      {
        status: "ok",
        stage: "review",
        profile: IA_TRC_RESOLUTIONS_PROFILE,
        reviewJsonPath: toRepositoryRelativePath(iaTrcResolutionsPaths.reviewJsonPath),
        reviewMarkdownPath: toRepositoryRelativePath(iaTrcResolutionsPaths.reviewMarkdownPath),
        stats: review.stats
      },
      null,
      2
    )
  );
}

async function parseCurrentCleanedText() {
  const cleanedText = await readFile(iaTrcResolutionsPaths.cleanedTextPath, "utf8");
  return parseIaTrcResolutionsProfile({
    extractedText: cleanedText,
    extractedTextPath: toRepositoryRelativePath(iaTrcResolutionsPaths.cleanedTextPath),
    sourcePdfPath: iaTrcResolutionsPaths.sourcePdfPath
  });
}

async function ensureCleanedTextExists() {
  try {
    await readFile(iaTrcResolutionsPaths.cleanedTextPath, "utf8");
  } catch {
    try {
      await runCleanStage();
    } catch {
      await runExtractStage();
      await runCleanStage();
    }
  }
}

function cleanExtractedText(text: string) {
  return `${text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim()}\n`;
}

function parseStage(value: string): Stage {
  if (value === "extract" || value === "parse" || value === "review" || value === "ingest") {
    return value;
  }

  throw new Error(`Unknown IA TRC resolutions ingestion stage: ${value}`);
}
