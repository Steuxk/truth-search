import path from "node:path";
import { parseOfferingFeast, type OfferingFeastDocument, type OfferingFeastSection, type OfferingFeastUnit } from "../../parsers/offeringFeast.js";
import type { DocumentUnit, DocumentUnitChunk, IngestionReviewArtifact, IngestionWarning } from "../types.js";

export const OFFERING_FEAST_PROFILE = "offering_feast" as const;
export const OFFERING_FEAST_SOURCE_URL =
  "https://ia.tjc.org/elibrary/ContentDetail.aspx?ItemID=14133&TOC=14133;14116;14117;14118;14119;14120;14121;14122;14124;14125;14126;14129;14130;14131&langid=1";

export const OFFERING_FEAST_SOURCE_METADATA = {
  source_type: "ia_official",
  source_name: "IA site",
  source_priority: "official",
  source_label: "Offering and Feast, IA site",
  source_url: OFFERING_FEAST_SOURCE_URL,
  source_line: "Offering and Feast, IA site"
} as const;

const SUSPICIOUSLY_SHORT_WORDS = 20;
const EXTREMELY_LONG_WORDS = 1000;

export type OfferingFeastProfileSource = {
  extractedText: string;
  extractedTextPath: string;
  sourcePdfPath: string;
};

export function parseOfferingFeastProfile(source: OfferingFeastProfileSource) {
  const parsedDocument = parseOfferingFeast(source.extractedText);
  const review = buildOfferingFeastReviewArtifact(parsedDocument, source);

  return {
    parsedDocument,
    review
  };
}

export function buildOfferingFeastReviewArtifact(
  parsedDocument: OfferingFeastDocument,
  source: OfferingFeastProfileSource
): IngestionReviewArtifact {
  const sourceFileName = path.basename(source.sourcePdfPath);
  const warnings: IngestionWarning[] = [];
  const units = buildDocumentUnits(parsedDocument, source.sourcePdfPath);

  for (const unit of units) {
    warnings.push(...unit.warnings);
  }

  return {
    schemaVersion: 1,
    profile: OFFERING_FEAST_PROFILE,
    documentName: parsedDocument.documentTitle,
    sourcePdfPath: source.sourcePdfPath,
    sourceFileName,
    extractedTextPath: source.extractedTextPath,
    generatedAt: new Date().toISOString(),
    stats: {
      meetingsDetected: parsedDocument.stats.sectionsDetected,
      proposalsDetected: units.length,
      resolutionsDetected: parsedDocument.stats.unitsDetected,
      chunksGenerated: units.reduce((count, unit) => count + unit.chunks.length, 0),
      warningCount: warnings.length
    },
    warnings,
    meetings: parsedDocument.sections.map((section) => ({
      meetingIndex: section.sectionIndex,
      meeting_title: `${section.section_id}. ${section.section_title}`,
      meeting_date: null,
      meeting_location: null,
      pageStart: section.pageStart,
      pageEnd: section.pageEnd,
      proposalCount: section.units.length
    })),
    units
  };
}

export function formatOfferingFeastReviewMarkdown(review: IngestionReviewArtifact) {
  const lines: string[] = [];

  lines.push("# Offering and Feast Ingestion Review");
  lines.push("");
  lines.push(`- Document: ${review.documentName}`);
  lines.push(`- Profile: ${review.profile}`);
  lines.push(`- Source line: ${OFFERING_FEAST_SOURCE_METADATA.source_line}`);
  lines.push(`- Source file: ${review.sourcePdfPath}`);
  lines.push(`- Extracted text: ${review.extractedTextPath}`);
  lines.push(`- Major sections detected: ${review.stats.meetingsDetected}`);
  lines.push(`- Content units detected: ${review.stats.proposalsDetected}`);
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
  lines.push("## Major Sections");
  lines.push("");
  lines.push("| # | Section | Pages | Units |");
  lines.push("| --- | --- | --- | --- |");
  for (const section of review.meetings) {
    lines.push(
      `| ${section.meetingIndex} | ${escapeMarkdownTable(section.meeting_title)} | ${section.pageStart}-${section.pageEnd} | ${section.proposalCount} |`
    );
  }

  lines.push("");
  lines.push("## Content Units");
  lines.push("");
  lines.push("| # | Unit ID | Header | Section | Pages | Words | Chunks | Warnings |");
  lines.push("| --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const unit of review.units) {
    lines.push(
      `| ${unit.proposalIndex} | ${escapeMarkdownTable(unit.proposal_id ?? "")} | ${escapeMarkdownTable(
        unit.proposal_title ?? ""
      )} | ${escapeMarkdownTable(unit.meeting_title)} | ${unit.pageStart ?? ""}-${unit.pageEnd ?? ""} | ${unit.wordCount} | ${
        unit.chunks.length
      } | ${unit.warnings.length} |`
    );
  }

  lines.push("");
  lines.push("## Sample Units");
  for (const unit of review.units.slice(0, 8)) {
    lines.push("");
    lines.push(`### ${unit.proposal_title ?? unit.unitId}`);
    lines.push("");
    lines.push(`- Unit ID: ${unit.unitId}`);
    lines.push(`- Section: ${unit.meeting_title}`);
    lines.push(`- Pages: ${unit.pageStart ?? ""}-${unit.pageEnd ?? ""}`);
    lines.push(`- Chunks: ${unit.chunks.length}`);
    lines.push("");
    lines.push(unit.text.slice(0, 700).trim());
    if (unit.text.length > 700) {
      lines.push("...");
    }
  }

  lines.push("");
  return `${lines.join("\n")}\n`;
}

function buildDocumentUnits(parsedDocument: OfferingFeastDocument, sourcePdfPath: string) {
  return parsedDocument.units.map((unit) => {
    const section = parsedDocument.sections[unit.sectionIndex];
    const warnings = buildUnitWarnings(unit, section);
    const unitId = `offering-feast-${slugify(unit.unit_id)}-${slugify(unit.unit_title)}`;
    const displayChunks = splitTextAtWordLimit(unit.text, EXTREMELY_LONG_WORDS);
    const chunks = displayChunks.map((chunkText, chunkPartIndex): DocumentUnitChunk => ({
      chunkIndex: unit.unitIndex * 1000 + chunkPartIndex,
      chunkText,
      heading: unit.unit_title,
      topic: unit.unit_title,
      excerpt: createExcerpt(chunkText),
      metadata: {
        profile: OFFERING_FEAST_PROFILE,
        ...OFFERING_FEAST_SOURCE_METADATA,
        source_pdf: sourcePdfPath,
        unit_type: "outline_section",
        unit_id: unitId,
        meeting_index: unit.sectionIndex,
        meeting_title: section ? `${section.section_id}. ${section.section_title}` : "",
        meeting_date: null,
        meeting_location: null,
        proposal_index: unit.unitIndex,
        proposal_local_index: unit.unitLocalIndex,
        proposal_id: unit.unit_id,
        proposal_title: unit.unit_title,
        source_reference: OFFERING_FEAST_SOURCE_METADATA.source_line,
        section_id: section?.section_id ?? null,
        section_title: section?.section_title ?? null,
        page_start: unit.pageStart || null,
        page_end: unit.pageEnd || null,
        section_type: "outline_section",
        chunk_part_index: chunkPartIndex,
        chunk_part_count: displayChunks.length
      }
    }));

    return {
      unitId,
      unitType: "outline_section",
      meetingIndex: unit.sectionIndex,
      proposalIndex: unit.unitIndex,
      proposalLocalIndex: unit.unitLocalIndex,
      proposal_id: unit.unit_id,
      proposal_title: unit.unit_title,
      meeting_title: section ? `${section.section_id}. ${section.section_title}` : "",
      meeting_date: null,
      meeting_location: null,
      pageStart: unit.pageStart || null,
      pageEnd: unit.pageEnd || null,
      text: unit.text,
      hasResolution: true,
      wordCount: countWords(unit.text),
      warnings,
      chunks
    } satisfies DocumentUnit;
  });
}

function buildUnitWarnings(unit: OfferingFeastUnit, section: OfferingFeastSection | undefined) {
  const warnings: IngestionWarning[] = [];
  const wordCount = countWords(unit.text);
  const unitId = `offering-feast-${slugify(unit.unit_id)}-${slugify(unit.unit_title)}`;

  if (!unit.unit_title) {
    warnings.push({
      code: "content_missing_heading",
      message: "Content unit has no detected heading.",
      meetingIndex: unit.sectionIndex,
      proposalIndex: unit.unitIndex,
      unitId
    });
  }

  if (wordCount < SUSPICIOUSLY_SHORT_WORDS) {
    warnings.push({
      code: "content_suspiciously_short",
      message: `Content unit text is suspiciously short (${wordCount} words).`,
      meetingIndex: unit.sectionIndex,
      proposalIndex: unit.unitIndex,
      unitId
    });
  }

  if (wordCount > EXTREMELY_LONG_WORDS) {
    warnings.push({
      code: "content_extremely_long",
      message: `Content unit text is extremely long (${wordCount} words).`,
      meetingIndex: unit.sectionIndex,
      proposalIndex: unit.unitIndex,
      unitId
    });
  }

  if (!unit.pageStart || !unit.pageEnd || !section) {
    warnings.push({
      code: "page_range_missing",
      message: "Content unit page range is missing.",
      meetingIndex: unit.sectionIndex,
      proposalIndex: unit.unitIndex,
      unitId
    });
  }

  return warnings;
}

function splitTextAtWordLimit(text: string, maxWords: number) {
  const words = text.trim().split(/\s+/).filter(Boolean);

  if (words.length <= maxWords) {
    return [text.trim()];
  }

  const chunks: string[] = [];
  const paragraphs = text.split(/\n(?=[1-5]\.\s+|[a-z]\.\s+|\([a-z]\)\s+)/g);
  let currentParagraphs: string[] = [];
  let currentWordCount = 0;

  for (const paragraph of paragraphs) {
    const trimmedParagraph = paragraph.trim();
    const paragraphWordCount = countWords(trimmedParagraph);

    if (!trimmedParagraph) {
      continue;
    }

    if (currentWordCount + paragraphWordCount > maxWords && currentParagraphs.length > 0) {
      chunks.push(currentParagraphs.join("\n"));
      currentParagraphs = [];
      currentWordCount = 0;
    }

    currentParagraphs.push(trimmedParagraph);
    currentWordCount += paragraphWordCount;
  }

  if (currentParagraphs.length > 0) {
    chunks.push(currentParagraphs.join("\n"));
  }

  return chunks.length > 0 ? chunks : [text.trim()];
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
