import path from "node:path";
import {
  parseTrcMeetingMinutes,
  type TrcParsedDocument,
  type TrcParsedMeeting,
  type TrcParsedProposal
} from "../../parsers/trcMeetingMinutes.js";
import type { DocumentUnit, DocumentUnitChunk, IngestionReviewArtifact, IngestionWarning } from "../types.js";

export const TRC_MEETING_MINUTES_PROFILE = "trc_meeting_minutes" as const;

const SUSPICIOUSLY_SHORT_WORDS = 20;
const EXTREMELY_LONG_WORDS = 1000;

export type TrcProfileSource = {
  extractedText: string;
  extractedTextPath: string;
  sourcePdfPath: string;
};

export function parseTrcMeetingMinutesProfile(source: TrcProfileSource) {
  const parsedDocument = parseTrcMeetingMinutes(source.extractedText);
  const review = buildTrcReviewArtifact(parsedDocument, source);

  return {
    parsedDocument,
    review
  };
}

export function buildTrcReviewArtifact(
  parsedDocument: TrcParsedDocument,
  source: TrcProfileSource
): IngestionReviewArtifact {
  const sourceFileName = path.basename(source.sourcePdfPath);
  const warnings: IngestionWarning[] = [];
  const units = buildDocumentUnits(parsedDocument, source.sourcePdfPath);

  warnings.push(...buildMeetingWarnings(parsedDocument.meetings));
  warnings.push(...buildDuplicateProposalWarnings(units));

  for (const unit of units) {
    warnings.push(...unit.warnings);
  }

  return {
    schemaVersion: 1,
    profile: TRC_MEETING_MINUTES_PROFILE,
    documentName: parsedDocument.documentTitle,
    sourcePdfPath: source.sourcePdfPath,
    sourceFileName,
    extractedTextPath: source.extractedTextPath,
    generatedAt: new Date().toISOString(),
    stats: {
      meetingsDetected: parsedDocument.stats.meetingsDetected,
      proposalsDetected: units.length,
      resolutionsDetected: parsedDocument.stats.resolutionsDetected,
      chunksGenerated: units.reduce((count, unit) => count + unit.chunks.length, 0),
      warningCount: warnings.length
    },
    warnings,
    meetings: parsedDocument.meetings.map((meeting) => ({
      meetingIndex: meeting.meetingIndex,
      meeting_title: meeting.meeting_title,
      meeting_date: meeting.meeting_date,
      meeting_location: meeting.meeting_location,
      pageStart: meeting.pageStart,
      pageEnd: meeting.pageEnd,
      proposalCount: meeting.proposals.length
    })),
    units
  };
}

export function formatTrcReviewMarkdown(review: IngestionReviewArtifact) {
  const lines: string[] = [];

  lines.push("# TRC Meeting Minutes Ingestion Review");
  lines.push("");
  lines.push(`- Document: ${review.documentName}`);
  lines.push(`- Profile: ${review.profile}`);
  lines.push(`- Source PDF: ${review.sourcePdfPath}`);
  lines.push(`- Extracted text: ${review.extractedTextPath}`);
  lines.push(`- Meetings detected: ${review.stats.meetingsDetected}`);
  lines.push(`- Proposals detected: ${review.stats.proposalsDetected}`);
  lines.push(`- Resolutions detected: ${review.stats.resolutionsDetected}`);
  lines.push(`- Chunks generated: ${review.stats.chunksGenerated}`);
  lines.push(`- Warnings: ${review.stats.warningCount}`);
  lines.push("");

  lines.push("## Warnings");
  if (review.warnings.length === 0) {
    lines.push("");
    lines.push("No warnings detected.");
  } else {
    lines.push("");
    for (const warning of review.warnings) {
      const scope = [
        warning.meetingIndex === undefined ? null : `meeting ${warning.meetingIndex}`,
        warning.proposalIndex === undefined ? null : `proposal ${warning.proposalIndex}`,
        warning.unitId ? `unit ${warning.unitId}` : null
      ]
        .filter(Boolean)
        .join(", ");
      lines.push(`- ${warning.code}${scope ? ` (${scope})` : ""}: ${warning.message}`);
    }
  }

  lines.push("");
  lines.push("## Meetings");
  lines.push("");
  lines.push("| # | Title | Date | Location | Proposals |");
  lines.push("| --- | --- | --- | --- | --- |");
  for (const meeting of review.meetings) {
    lines.push(
      `| ${meeting.meetingIndex} | ${escapeMarkdownTable(meeting.meeting_title)} | ${escapeMarkdownTable(
        meeting.meeting_date ?? ""
      )} | ${escapeMarkdownTable(meeting.meeting_location ?? "")} | ${meeting.proposalCount} |`
    );
  }

  lines.push("");
  lines.push("## Proposals");
  lines.push("");
  lines.push("| # | Proposal ID | Title | Pages | Resolution? | Words | Warnings |");
  lines.push("| --- | --- | --- | --- | --- | --- | --- |");
  for (const unit of review.units) {
    lines.push(
      `| ${unit.proposalIndex} | ${escapeMarkdownTable(unit.proposal_id ?? "")} | ${escapeMarkdownTable(
        unit.proposal_title ?? ""
      )} | ${unit.pageStart ?? ""}-${unit.pageEnd ?? ""} | ${unit.hasResolution ? "yes" : "no"} | ${
        unit.wordCount
      } | ${unit.warnings.length} |`
    );
  }

  lines.push("");
  lines.push("## Sample Units");
  for (const unit of review.units.slice(0, 10)) {
    lines.push("");
    lines.push(`### ${unit.proposal_id ?? unit.unitId}`);
    lines.push("");
    lines.push(`- Title: ${unit.proposal_title ?? ""}`);
    lines.push(`- Meeting: ${unit.meeting_title}`);
    lines.push(`- Date: ${unit.meeting_date ?? ""}`);
    lines.push(`- Pages: ${unit.pageStart ?? ""}-${unit.pageEnd ?? ""}`);
    lines.push(`- Chunks: ${unit.chunks.length}`);
    lines.push("");
    lines.push(unit.text.slice(0, 600).trim());
    if (unit.text.length > 600) {
      lines.push("...");
    }
  }

  lines.push("");
  return `${lines.join("\n")}\n`;
}

function buildDocumentUnits(parsedDocument: TrcParsedDocument, sourcePdfPath: string) {
  return parsedDocument.proposals.map((proposal) => {
    const meeting = parsedDocument.meetings[proposal.meetingIndex];
    const displayTitle = buildDisplayTitle(proposal);
    const warnings = buildProposalWarnings(proposal, meeting);
    const unitId = buildUnitId(proposal, meeting);
    const hasResolution = proposal.sections.some((section) => section.section_type === "resolution");
    const wordCount = countWords(proposal.text);
    const displayChunks = buildDisplayChunks(proposal);
    const chunks = displayChunks.map((chunk, chunkPartIndex): DocumentUnitChunk => ({
      chunkIndex: chunk.chunkIndex,
      chunkText: chunk.text,
      heading: displayTitle ?? proposal.proposal_id,
      topic: displayTitle ?? proposal.proposal_id,
      excerpt: createExcerpt(chunk.text),
      metadata: {
        profile: TRC_MEETING_MINUTES_PROFILE,
        source_pdf: sourcePdfPath,
        unit_type: "proposal",
        unit_id: unitId,
        meeting_index: proposal.meetingIndex,
        meeting_title: meeting?.meeting_title ?? "",
        meeting_date: meeting?.meeting_date ?? null,
        meeting_location: meeting?.meeting_location ?? null,
        proposal_index: proposal.proposalIndex,
        proposal_local_index: proposal.proposalLocalIndex,
        proposal_id: proposal.proposal_id,
        proposal_title: displayTitle,
        page_start: proposal.pageStart || null,
        page_end: proposal.pageEnd || null,
        section_type: "proposal",
        chunk_part_index: chunkPartIndex,
        chunk_part_count: displayChunks.length
      }
    }));

    return {
      unitId,
      unitType: "proposal",
      meetingIndex: proposal.meetingIndex,
      proposalIndex: proposal.proposalIndex,
      proposalLocalIndex: proposal.proposalLocalIndex,
      proposal_id: proposal.proposal_id,
      proposal_title: displayTitle,
      meeting_title: meeting?.meeting_title ?? "",
      meeting_date: meeting?.meeting_date ?? null,
      meeting_location: meeting?.meeting_location ?? null,
      pageStart: proposal.pageStart || null,
      pageEnd: proposal.pageEnd || null,
      text: proposal.text,
      hasResolution,
      wordCount,
      warnings,
      chunks
    } satisfies DocumentUnit;
  });
}

function buildDisplayChunks(proposal: TrcParsedProposal) {
  const sourceText = buildDisplaySourceText(proposal);
  const cleanSourceText = sourceText.trim() || proposal.text.trim();

  return splitTextAtWordLimit(cleanSourceText, EXTREMELY_LONG_WORDS).map((text, index) => ({
    chunkIndex: proposal.chunks[index]?.chunkIndex ?? proposal.chunks[0]?.chunkIndex ?? proposal.proposalIndex,
    text
  }));
}

function buildDisplayTitle(proposal: TrcParsedProposal) {
  if (isItemsOfDiscussionProposal(proposal)) {
    return extractItemsOfDiscussionTitle(proposal.text) ?? proposal.proposal_title;
  }

  return proposal.proposal_title;
}

function buildDisplaySourceText(proposal: TrcParsedProposal) {
  if (isItemsOfDiscussionProposal(proposal)) {
    return stripItemsOfDiscussionHeading(proposal.text);
  }

  const contentSections = proposal.sections.filter((section) => section.section_type !== "proposal");

  if (contentSections.length > 0) {
    return contentSections.map((section) => section.text).join("\n");
  }

  return stripLeadingUnitHeading(proposal.text);
}

function isItemsOfDiscussionProposal(proposal: TrcParsedProposal) {
  return /^Items of Discussion$/i.test(proposal.proposal_title ?? "") || /^Items of Discussion\s*:/i.test(proposal.text);
}

function extractItemsOfDiscussionTitle(text: string) {
  const lines = text.split("\n").map((line) => line.trim());
  const items: string[] = [];
  let currentItem: string[] = [];
  let inItems = false;

  for (const line of lines) {
    if (/^Items of Discussion\s*:/i.test(line)) {
      inItems = true;
      continue;
    }

    if (!inItems) {
      continue;
    }

    if (/^(?:Discussion and Resolution|Resolution|Resolutions)\s*:/i.test(line)) {
      break;
    }

    const itemMatch = line.match(/^\d+\.\s*(.+)$/);

    if (itemMatch?.[1]) {
      if (currentItem.length > 0) {
        items.push(currentItem.join(" ").replace(/\s+/g, " ").trim());
      }

      currentItem = [itemMatch[1].trim()];
      continue;
    }

    if (currentItem.length > 0 && line) {
      currentItem.push(line);
    }
  }

  if (currentItem.length > 0) {
    items.push(currentItem.join(" ").replace(/\s+/g, " ").trim());
  }

  return items.length > 0 ? items.join("\n") : null;
}

function stripItemsOfDiscussionHeading(text: string) {
  const lines = text.split("\n");
  const contentStart = lines.findIndex((line) => /^(?:Discussion and Resolution|Resolution|Resolutions)\s*:/i.test(line.trim()));

  if (contentStart !== -1) {
    return lines.slice(contentStart).join("\n").trim();
  }

  return stripLeadingUnitHeading(text);
}

function stripLeadingUnitHeading(text: string) {
  const lines = text.split("\n");
  const firstLine = lines[0]?.trim() ?? "";

  if (
    /^(?:PROPOSAL|PROPOSRL)\s+TR\s*\d{3}\s*:/i.test(firstLine) ||
    /^(?:\d+\.\s*)?Proposal\s*#\s*\d+\s*:/i.test(firstLine) ||
    /^(?:I|II|III|IV|V|VI|VII|VIII|IX|X)\.\s+/i.test(firstLine) ||
    /^[A-Z]\.\s+/.test(firstLine) ||
    /^\d+\.\s+/.test(firstLine) ||
    /^Items of Discussion\s*:/i.test(firstLine)
  ) {
    return lines.slice(1).join("\n").trim();
  }

  return text.trim();
}

function splitTextAtWordLimit(text: string, maxWords: number) {
  const words = text.trim().split(/\s+/).filter(Boolean);

  if (words.length <= maxWords) {
    return [text.trim()];
  }

  const paragraphs = text
    .split(/\n\s*\n/g)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const chunks: string[] = [];
  let currentParagraphs: string[] = [];
  let currentWordCount = 0;

  for (const paragraph of paragraphs) {
    const paragraphWordCount = countWords(paragraph);

    if (currentWordCount + paragraphWordCount > maxWords && currentParagraphs.length > 0) {
      chunks.push(currentParagraphs.join("\n\n"));
      currentParagraphs = [];
      currentWordCount = 0;
    }

    currentParagraphs.push(paragraph);
    currentWordCount += paragraphWordCount;
  }

  if (currentParagraphs.length > 0) {
    chunks.push(currentParagraphs.join("\n\n"));
  }

  return chunks.length > 0 ? chunks : [text.trim()];
}

function buildMeetingWarnings(meetings: TrcParsedMeeting[]) {
  const warnings: IngestionWarning[] = [];

  for (const meeting of meetings) {
    if (!meeting.meeting_date) {
      warnings.push({
        code: "meeting_missing_date",
        message: "Meeting has no detected date.",
        meetingIndex: meeting.meetingIndex
      });
    }
  }

  return warnings;
}

function buildProposalWarnings(proposal: TrcParsedProposal, meeting: TrcParsedMeeting | undefined) {
  const warnings: IngestionWarning[] = [];
  const unitId = buildUnitId(proposal, meeting);
  const wordCount = countWords(proposal.text);
  const hasResolution = proposal.sections.some((section) => section.section_type === "resolution");

  if (!proposal.proposal_title) {
    warnings.push({
      code: "proposal_missing_title",
      message: "Proposal has no detected title.",
      meetingIndex: proposal.meetingIndex,
      proposalIndex: proposal.proposalIndex,
      unitId
    });
  }

  if (!hasResolution) {
    warnings.push({
      code: "proposal_missing_resolution",
      message: "Proposal has no detected resolution section.",
      meetingIndex: proposal.meetingIndex,
      proposalIndex: proposal.proposalIndex,
      unitId
    });
  }

  if (wordCount < SUSPICIOUSLY_SHORT_WORDS) {
    warnings.push({
      code: "proposal_suspiciously_short",
      message: `Proposal text is suspiciously short (${wordCount} words).`,
      meetingIndex: proposal.meetingIndex,
      proposalIndex: proposal.proposalIndex,
      unitId
    });
  }

  if (wordCount > EXTREMELY_LONG_WORDS) {
    warnings.push({
      code: "proposal_extremely_long",
      message: `Proposal text is extremely long (${wordCount} words).`,
      meetingIndex: proposal.meetingIndex,
      proposalIndex: proposal.proposalIndex,
      unitId
    });
  }

  if (!proposal.pageStart || !proposal.pageEnd) {
    warnings.push({
      code: "page_range_missing",
      message: "Proposal page range is missing.",
      meetingIndex: proposal.meetingIndex,
      proposalIndex: proposal.proposalIndex,
      unitId
    });
  }

  for (const section of proposal.sections) {
    if (section.section_type === "unknown") {
      warnings.push({
        code: "unknown_section_type",
        message: `Unknown section type near marker ${section.marker ?? "(none)"}.`,
        meetingIndex: proposal.meetingIndex,
        proposalIndex: proposal.proposalIndex,
        unitId
      });
    }
  }

  return warnings;
}

function buildDuplicateProposalWarnings(units: DocumentUnit[]) {
  const warnings: IngestionWarning[] = [];
  const seen = new Map<string, DocumentUnit>();

  for (const unit of units) {
    if (!unit.proposal_id) {
      continue;
    }

    const existing = seen.get(unit.proposal_id);

    if (existing) {
      warnings.push({
        code: "duplicate_proposal_id",
        message: `Duplicate proposal id ${unit.proposal_id}.`,
        meetingIndex: unit.meetingIndex,
        proposalIndex: unit.proposalIndex,
        unitId: unit.unitId
      });
      warnings.push({
        code: "duplicate_proposal_id",
        message: `Duplicate proposal id ${existing.proposal_id}.`,
        meetingIndex: existing.meetingIndex,
        proposalIndex: existing.proposalIndex,
        unitId: existing.unitId
      });
      continue;
    }

    seen.set(unit.proposal_id, unit);
  }

  return warnings;
}

function buildUnitId(proposal: TrcParsedProposal, meeting: TrcParsedMeeting | undefined) {
  const datePart = slugify(meeting?.meeting_date ?? `meeting-${proposal.meetingIndex}`);
  const proposalPart = slugify(proposal.proposal_id ?? `proposal-${proposal.proposalLocalIndex}`);
  return `trc-${datePart}-${proposalPart}`;
}

function countWords(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function createExcerpt(text: string) {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const excerpt = words.slice(0, 45).join(" ");
  return words.length > 45 ? `${excerpt}...` : excerpt;
}

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function escapeMarkdownTable(value: string) {
  return value.replace(/\|/g, "\\|").replace(/\n/g, " ");
}
