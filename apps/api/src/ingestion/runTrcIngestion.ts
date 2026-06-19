import { copyFile, readFile, writeFile } from "node:fs/promises";
import {
  ensureProcessedDirectories,
  toRepositoryRelativePath,
  trcMeetingMinutesPaths
} from "./paths.js";
import {
  formatTrcReviewMarkdown,
  parseTrcMeetingMinutesProfile,
  TRC_MEETING_MINUTES_PROFILE
} from "./profiles/trcMeetingMinutesProfile.js";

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
  await copyFile(trcMeetingMinutesPaths.legacyExtractedTextPath, trcMeetingMinutesPaths.extractedTextPath);
  console.log(
    JSON.stringify(
      {
        status: "ok",
        stage: "extract",
        profile: TRC_MEETING_MINUTES_PROFILE,
        source: toRepositoryRelativePath(trcMeetingMinutesPaths.legacyExtractedTextPath),
        output: toRepositoryRelativePath(trcMeetingMinutesPaths.extractedTextPath)
      },
      null,
      2
    )
  );
}

async function runCleanStage() {
  const extractedText = await readFile(trcMeetingMinutesPaths.extractedTextPath, "utf8");
  const cleanedText = cleanExtractedText(extractedText);
  await writeFile(trcMeetingMinutesPaths.cleanedTextPath, cleanedText, "utf8");
}

async function runParseStage() {
  await ensureCleanedTextExists();
  const { parsedDocument } = await parseCurrentCleanedText();

  await writeFile(
    trcMeetingMinutesPaths.parsedMeetingsPath,
    `${JSON.stringify(
      {
        profile: TRC_MEETING_MINUTES_PROFILE,
        sourcePdfPath: trcMeetingMinutesPaths.sourcePdfPath,
        extractedTextPath: toRepositoryRelativePath(trcMeetingMinutesPaths.cleanedTextPath),
        stats: parsedDocument.stats,
        meetings: parsedDocument.meetings.map((meeting) => ({
          meetingIndex: meeting.meetingIndex,
          meeting_title: meeting.meeting_title,
          meeting_date: meeting.meeting_date,
          meeting_location: meeting.meeting_location,
          pageStart: meeting.pageStart,
          pageEnd: meeting.pageEnd,
          proposalCount: meeting.proposals.length,
          proposals: meeting.proposals.map((proposal) => ({
            proposalIndex: proposal.proposalIndex,
            proposalLocalIndex: proposal.proposalLocalIndex,
            proposal_id: proposal.proposal_id,
            proposal_title: proposal.proposal_title,
            pageStart: proposal.pageStart,
            pageEnd: proposal.pageEnd,
            sectionCount: proposal.sections.length,
            chunkCount: proposal.chunks.length
          }))
        }))
      },
      null,
      2
    )}\n`,
    "utf8"
  );

  await writeFile(
    trcMeetingMinutesPaths.parsedProposalsPath,
    `${JSON.stringify(
      {
        profile: TRC_MEETING_MINUTES_PROFILE,
        sourcePdfPath: trcMeetingMinutesPaths.sourcePdfPath,
        extractedTextPath: toRepositoryRelativePath(trcMeetingMinutesPaths.cleanedTextPath),
        stats: parsedDocument.stats,
        proposals: parsedDocument.proposals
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
        profile: TRC_MEETING_MINUTES_PROFILE,
        parsedMeetingsPath: toRepositoryRelativePath(trcMeetingMinutesPaths.parsedMeetingsPath),
        parsedProposalsPath: toRepositoryRelativePath(trcMeetingMinutesPaths.parsedProposalsPath),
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

  await writeFile(trcMeetingMinutesPaths.reviewJsonPath, `${JSON.stringify(review, null, 2)}\n`, "utf8");
  await writeFile(trcMeetingMinutesPaths.reviewMarkdownPath, formatTrcReviewMarkdown(review), "utf8");

  console.log(
    JSON.stringify(
      {
        status: "ok",
        stage: "review",
        profile: TRC_MEETING_MINUTES_PROFILE,
        reviewJsonPath: toRepositoryRelativePath(trcMeetingMinutesPaths.reviewJsonPath),
        reviewMarkdownPath: toRepositoryRelativePath(trcMeetingMinutesPaths.reviewMarkdownPath),
        stats: review.stats
      },
      null,
      2
    )
  );
}

async function parseCurrentCleanedText() {
  const cleanedText = await readFile(trcMeetingMinutesPaths.cleanedTextPath, "utf8");
  return parseTrcMeetingMinutesProfile({
    extractedText: cleanedText,
    extractedTextPath: toRepositoryRelativePath(trcMeetingMinutesPaths.cleanedTextPath),
    sourcePdfPath: trcMeetingMinutesPaths.sourcePdfPath
  });
}

async function ensureCleanedTextExists() {
  try {
    await readFile(trcMeetingMinutesPaths.cleanedTextPath, "utf8");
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

  throw new Error(`Unknown TRC ingestion stage: ${value}`);
}
