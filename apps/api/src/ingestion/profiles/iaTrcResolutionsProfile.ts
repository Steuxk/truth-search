import path from "node:path";
import {
  parseIaTrcResolutions,
  type IaTrcResolutionDocument,
  type IaTrcResolutionSection,
  type IaTrcResolutionUnit
} from "../../parsers/iaTrcResolutions.js";
import type { DocumentUnit, DocumentUnitChunk, IngestionReviewArtifact, IngestionWarning } from "../types.js";

export const IA_TRC_RESOLUTIONS_PROFILE = "ia_trc_resolutions" as const;

const SUSPICIOUSLY_SHORT_WORDS = 20;
const EXTREMELY_LONG_WORDS = 1000;

export type IaTrcResolutionsProfileSource = {
  extractedText: string;
  extractedTextPath: string;
  sourcePdfPath: string;
};

export function parseIaTrcResolutionsProfile(source: IaTrcResolutionsProfileSource) {
  const parsedDocument = parseIaTrcResolutions(source.extractedText);
  const review = buildIaTrcResolutionsReviewArtifact(parsedDocument, source);

  return {
    parsedDocument,
    review
  };
}

export function buildIaTrcResolutionsReviewArtifact(
  parsedDocument: IaTrcResolutionDocument,
  source: IaTrcResolutionsProfileSource
): IngestionReviewArtifact {
  const sourceFileName = path.basename(source.sourcePdfPath);
  const warnings: IngestionWarning[] = [];
  const units = buildDocumentUnits(parsedDocument, source.sourcePdfPath);

  for (const unit of units) {
    warnings.push(...unit.warnings);
  }

  return {
    schemaVersion: 1,
    profile: IA_TRC_RESOLUTIONS_PROFILE,
    documentName: parsedDocument.documentTitle,
    sourcePdfPath: source.sourcePdfPath,
    sourceFileName,
    extractedTextPath: source.extractedTextPath,
    generatedAt: new Date().toISOString(),
    stats: {
      meetingsDetected: parsedDocument.stats.sectionsDetected,
      proposalsDetected: units.length,
      resolutionsDetected: parsedDocument.stats.resolutionsDetected,
      chunksGenerated: units.reduce((count, unit) => count + unit.chunks.length, 0),
      warningCount: warnings.length
    },
    warnings,
    meetings: parsedDocument.sections.map((section) => ({
      meetingIndex: section.sectionIndex,
      meeting_title: `${section.section_id} ${section.section_title}`,
      meeting_date: null,
      meeting_location: null,
      pageStart: section.pageStart,
      pageEnd: section.pageEnd,
      proposalCount: section.resolutions.length
    })),
    units
  };
}

export function formatIaTrcResolutionsReviewMarkdown(review: IngestionReviewArtifact) {
  const lines: string[] = [];

  lines.push("# IA TRC Resolutions Ingestion Review");
  lines.push("");
  lines.push(`- Document: ${review.documentName}`);
  lines.push(`- Profile: ${review.profile}`);
  lines.push(`- Source PDF: ${review.sourcePdfPath}`);
  lines.push(`- Extracted text: ${review.extractedTextPath}`);
  lines.push(`- Sections detected: ${review.stats.meetingsDetected}`);
  lines.push(`- Resolution units detected: ${review.stats.proposalsDetected}`);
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
        warning.meetingIndex === undefined ? null : `section ${warning.meetingIndex}`,
        warning.proposalIndex === undefined ? null : `unit ${warning.proposalIndex}`,
        warning.unitId ? `unit id ${warning.unitId}` : null
      ]
        .filter(Boolean)
        .join(", ");
      lines.push(`- ${warning.code}${scope ? ` (${scope})` : ""}: ${warning.message}`);
    }
  }

  lines.push("");
  lines.push("## Sections");
  lines.push("");
  lines.push("| # | Section | Pages | Units |");
  lines.push("| --- | --- | --- | --- |");
  for (const section of review.meetings) {
    lines.push(
      `| ${section.meetingIndex} | ${escapeMarkdownTable(section.meeting_title)} | ${section.pageStart}-${section.pageEnd} | ${section.proposalCount} |`
    );
  }

  lines.push("");
  lines.push("## Resolution Units");
  lines.push("");
  lines.push("| # | Resolution ID | Title | Source Ref | Pages | Resolution? | Words | Warnings |");
  lines.push("| --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const unit of review.units) {
    lines.push(
      `| ${unit.proposalIndex} | ${escapeMarkdownTable(unit.proposal_id ?? "")} | ${escapeMarkdownTable(
        unit.proposal_title ?? ""
      )} | ${escapeMarkdownTable(String(unit.chunks[0]?.metadata.source_reference ?? ""))} | ${
        unit.pageStart ?? ""
      }-${unit.pageEnd ?? ""} | ${unit.hasResolution ? "yes" : "no"} | ${unit.wordCount} | ${unit.warnings.length} |`
    );
  }

  lines.push("");
  lines.push("## Sample Units");
  for (const unit of review.units.slice(0, 10)) {
    lines.push("");
    lines.push(`### ${unit.proposal_id ?? unit.unitId}`);
    lines.push("");
    lines.push(`- Title: ${unit.proposal_title ?? ""}`);
    lines.push(`- Section: ${unit.meeting_title}`);
    lines.push(`- Source ref: ${unit.chunks[0]?.metadata.source_reference ?? ""}`);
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

function buildDocumentUnits(parsedDocument: IaTrcResolutionDocument, sourcePdfPath: string) {
  return parsedDocument.resolutions.map((resolution) => {
    const section = parsedDocument.sections[resolution.sectionIndex];
    const warnings = buildResolutionWarnings(resolution, section);
    const unitId = buildUnitId(resolution, section);
    const displayChunks = splitTextAtWordLimit(stripLeadingUnitHeading(resolution.text), EXTREMELY_LONG_WORDS);
    const chunks = displayChunks.map((chunkText, chunkPartIndex): DocumentUnitChunk => ({
      chunkIndex: resolution.resolutionIndex * 1000 + chunkPartIndex,
      chunkText,
      heading: resolution.resolution_title,
      topic: resolution.resolution_title,
      excerpt: createExcerpt(chunkText),
      metadata: {
        profile: IA_TRC_RESOLUTIONS_PROFILE,
        source_pdf: sourcePdfPath,
        unit_type: "resolution",
        unit_id: unitId,
        meeting_index: resolution.sectionIndex,
        meeting_title: section ? `${section.section_id} ${section.section_title}` : "",
        meeting_date: null,
        meeting_location: null,
        proposal_index: resolution.resolutionIndex,
        proposal_local_index: resolution.resolutionLocalIndex,
        proposal_id: resolution.resolution_id,
        proposal_title: resolution.resolution_title,
        source_reference: resolution.source_reference,
        section_id: section?.section_id ?? null,
        section_title: section?.section_title ?? null,
        page_start: resolution.pageStart || null,
        page_end: resolution.pageEnd || null,
        section_type: "resolution",
        chunk_part_index: chunkPartIndex,
        chunk_part_count: displayChunks.length
      }
    }));

    return {
      unitId,
      unitType: "resolution",
      meetingIndex: resolution.sectionIndex,
      proposalIndex: resolution.resolutionIndex,
      proposalLocalIndex: resolution.resolutionLocalIndex,
      proposal_id: resolution.resolution_id,
      proposal_title: resolution.resolution_title,
      meeting_title: section ? `${section.section_id} ${section.section_title}` : "",
      meeting_date: null,
      meeting_location: null,
      pageStart: resolution.pageStart || null,
      pageEnd: resolution.pageEnd || null,
      text: resolution.text,
      hasResolution: resolution.hasResolution,
      wordCount: countWords(resolution.text),
      warnings,
      chunks
    } satisfies DocumentUnit;
  });
}

function buildResolutionWarnings(resolution: IaTrcResolutionUnit, section: IaTrcResolutionSection | undefined) {
  const warnings: IngestionWarning[] = [];
  const unitId = buildUnitId(resolution, section);
  const wordCount = countWords(resolution.text);

  if (!resolution.resolution_title) {
    warnings.push({
      code: "proposal_missing_title",
      message: "Resolution unit has no detected title.",
      meetingIndex: resolution.sectionIndex,
      proposalIndex: resolution.resolutionIndex,
      unitId
    });
  }

  if (!resolution.hasResolution) {
    warnings.push({
      code: "proposal_missing_resolution",
      message: "Resolution unit has no detected resolution section.",
      meetingIndex: resolution.sectionIndex,
      proposalIndex: resolution.resolutionIndex,
      unitId
    });
  }

  if (wordCount < SUSPICIOUSLY_SHORT_WORDS) {
    warnings.push({
      code: "proposal_suspiciously_short",
      message: `Resolution unit text is suspiciously short (${wordCount} words).`,
      meetingIndex: resolution.sectionIndex,
      proposalIndex: resolution.resolutionIndex,
      unitId
    });
  }

  if (wordCount > EXTREMELY_LONG_WORDS) {
    warnings.push({
      code: "proposal_extremely_long",
      message: `Resolution unit text is extremely long (${wordCount} words).`,
      meetingIndex: resolution.sectionIndex,
      proposalIndex: resolution.resolutionIndex,
      unitId
    });
  }

  if (!resolution.pageStart || !resolution.pageEnd) {
    warnings.push({
      code: "page_range_missing",
      message: "Resolution unit page range is missing.",
      meetingIndex: resolution.sectionIndex,
      proposalIndex: resolution.resolutionIndex,
      unitId
    });
  }

  return warnings;
}

function stripLeadingUnitHeading(text: string) {
  return text.replace(/^\d+\.\s+[^\n]+(?:\n(?!Suggestions|Suggestion|Resolution|Resolutions|Rationale).+){0,7}/i, "").trim() || text.trim();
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

function buildUnitId(resolution: IaTrcResolutionUnit, section: IaTrcResolutionSection | undefined) {
  return `ia-trc-${slugify(section?.section_id ?? `section-${resolution.sectionIndex}`)}-${slugify(
    resolution.resolution_id
  )}`;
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
