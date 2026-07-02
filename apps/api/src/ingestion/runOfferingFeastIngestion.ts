import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import {
  ensureProcessedDirectories,
  offeringFeastPaths,
  resolveFromRepositoryRoot,
  toRepositoryRelativePath
} from "./paths.js";
import {
  formatOfferingFeastReviewMarkdown,
  OFFERING_FEAST_PROFILE,
  parseOfferingFeastProfile
} from "./profiles/offeringFeastProfile.js";

type Stage = "extract" | "parse" | "review" | "ingest";

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    await runOfferingFeastIngestion(parseStage(process.argv[2] ?? "ingest"));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}

export async function runOfferingFeastIngestion(stage: Stage = "ingest") {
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
}

async function runExtractStage() {
  const sourceMarkdownPath = resolveFromRepositoryRoot(offeringFeastPaths.sourceMarkdownPath);
  const sourceMarkdown = await readFile(sourceMarkdownPath, "utf8");
  await writeFile(offeringFeastPaths.extractedTextPath, sourceMarkdown, "utf8");
  console.log(
    JSON.stringify(
      {
        status: "ok",
        stage: "extract",
        profile: OFFERING_FEAST_PROFILE,
        source: offeringFeastPaths.sourceMarkdownPath,
        output: toRepositoryRelativePath(offeringFeastPaths.extractedTextPath)
      },
      null,
      2
    )
  );
}

async function runCleanStage() {
  const extractedText = await readFile(offeringFeastPaths.extractedTextPath, "utf8");
  const cleanedText = cleanExtractedText(extractedText);
  await writeFile(offeringFeastPaths.cleanedTextPath, cleanedText, "utf8");
}

async function runParseStage() {
  await ensureCleanedTextExists();
  const { parsedDocument } = await parseCurrentCleanedText();

  await writeFile(
    offeringFeastPaths.parsedSectionsPath,
    `${JSON.stringify(
      {
        profile: OFFERING_FEAST_PROFILE,
        sourcePdfPath: offeringFeastPaths.sourceMarkdownPath,
        extractedTextPath: toRepositoryRelativePath(offeringFeastPaths.cleanedTextPath),
        stats: parsedDocument.stats,
        sections: parsedDocument.sections.map((section) => ({
          sectionIndex: section.sectionIndex,
          section_id: section.section_id,
          section_title: section.section_title,
          pageStart: section.pageStart,
          pageEnd: section.pageEnd,
          unitCount: section.units.length,
          units: section.units.map((unit) => ({
            unitIndex: unit.unitIndex,
            unitLocalIndex: unit.unitLocalIndex,
            unit_id: unit.unit_id,
            unit_title: unit.unit_title,
            pageStart: unit.pageStart,
            pageEnd: unit.pageEnd
          }))
        }))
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
        profile: OFFERING_FEAST_PROFILE,
        parsedSectionsPath: toRepositoryRelativePath(offeringFeastPaths.parsedSectionsPath),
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

  await writeFile(offeringFeastPaths.reviewJsonPath, `${JSON.stringify(review, null, 2)}\n`, "utf8");
  await writeFile(offeringFeastPaths.reviewMarkdownPath, formatOfferingFeastReviewMarkdown(review), "utf8");

  console.log(
    JSON.stringify(
      {
        status: "ok",
        stage: "review",
        profile: OFFERING_FEAST_PROFILE,
        reviewJsonPath: toRepositoryRelativePath(offeringFeastPaths.reviewJsonPath),
        reviewMarkdownPath: toRepositoryRelativePath(offeringFeastPaths.reviewMarkdownPath),
        stats: review.stats
      },
      null,
      2
    )
  );
}

async function parseCurrentCleanedText() {
  const cleanedText = await readFile(offeringFeastPaths.cleanedTextPath, "utf8");
  return parseOfferingFeastProfile({
    extractedText: cleanedText,
    extractedTextPath: toRepositoryRelativePath(offeringFeastPaths.cleanedTextPath),
    sourcePdfPath: offeringFeastPaths.sourceMarkdownPath
  });
}

async function ensureCleanedTextExists() {
  try {
    await readFile(offeringFeastPaths.cleanedTextPath, "utf8");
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

  throw new Error(`Unknown Offering and Feast ingestion stage: ${value}`);
}
