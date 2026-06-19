import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { parseTrcMeetingMinutes } from "./trcMeetingMinutes.js";

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const DEFAULT_EXTRACTED_TEXT_PATH = path.resolve(
  repositoryRoot,
  "data/processed/debug/1988-2025-USGA-TRC-Meeting-Minutes-English.extracted.txt"
);
const DEFAULT_OUTPUT_DIRECTORY = path.resolve(repositoryRoot, "data/processed/parsed");

const extractedTextPath = process.env.TRC_EXTRACTED_TEXT_PATH
  ? path.resolve(process.env.TRC_EXTRACTED_TEXT_PATH)
  : DEFAULT_EXTRACTED_TEXT_PATH;
const outputDirectory = process.env.TRC_PARSED_OUTPUT_DIR
  ? path.resolve(process.env.TRC_PARSED_OUTPUT_DIR)
  : DEFAULT_OUTPUT_DIRECTORY;

try {
  const extractedText = await readFile(extractedTextPath, "utf8");
  const parsedDocument = parseTrcMeetingMinutes(extractedText);
  await mkdir(outputDirectory, { recursive: true });

  const parsedMeetingsPath = path.join(outputDirectory, "parsed-meetings.json");
  const parsedProposalsPath = path.join(outputDirectory, "parsed-proposals.json");

  await writeFile(
    parsedMeetingsPath,
    `${JSON.stringify(
      {
        sourceTextPath: extractedTextPath,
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
    parsedProposalsPath,
    `${JSON.stringify(
      {
        sourceTextPath: extractedTextPath,
        stats: parsedDocument.stats,
        proposals: parsedDocument.proposals.map((proposal) => ({
          proposalIndex: proposal.proposalIndex,
          meetingIndex: proposal.meetingIndex,
          proposalLocalIndex: proposal.proposalLocalIndex,
          proposal_id: proposal.proposal_id,
          proposal_title: proposal.proposal_title,
          pageStart: proposal.pageStart,
          pageEnd: proposal.pageEnd,
          text: proposal.text,
          sections: proposal.sections,
          chunks: proposal.chunks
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
        sourceTextPath: extractedTextPath,
        parsedMeetingsPath,
        parsedProposalsPath,
        stats: parsedDocument.stats
      },
      null,
      2
    )
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
