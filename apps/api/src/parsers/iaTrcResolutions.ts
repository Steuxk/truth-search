export type IaTrcResolutionSection = {
  sectionIndex: number;
  section_id: string;
  section_title: string;
  pageStart: number;
  pageEnd: number;
  resolutions: IaTrcResolutionUnit[];
};

export type IaTrcResolutionUnit = {
  resolutionIndex: number;
  sectionIndex: number;
  resolutionLocalIndex: number;
  resolution_id: string;
  resolution_title: string;
  source_reference: string | null;
  pageStart: number;
  pageEnd: number;
  text: string;
  hasResolution: boolean;
};

export type IaTrcResolutionStats = {
  sectionsDetected: number;
  resolutionsDetected: number;
  chunksGenerated: number;
};

export type IaTrcResolutionDocument = {
  documentTitle: string;
  sections: IaTrcResolutionSection[];
  resolutions: IaTrcResolutionUnit[];
  stats: IaTrcResolutionStats;
};

type SourceLine = {
  page: number;
  line: number;
  text: string;
};

type SectionBoundary = {
  lineIndex: number;
  page: number;
  section_id: string;
  section_title: string;
};

type ResolutionBoundary = {
  lineIndex: number;
  page: number;
  localIndex: number;
  title: string;
  sourceReference: string | null;
};

const DOCUMENT_TITLE = "IA TRC Resolutions (English) - 2025 Edition";
const CHAPTER_HEADER_PATTERN = /^IA HANDBOOK\s+/i;
const PAGE_MARKER_PATTERN = /^===== PAGE (\d+) =====$/;
const SECTION_HEADING_PATTERN = /^(11-[1-6])\s+(.+)$/;
const PAGE_FOOTER_PATTERN = /^11-\d+$/;
const NUMBERED_HEADING_PATTERN = /^(\d+)\.\s+(.+)$/;
const CONTENT_LIST_PATTERN = /^(?:[a-z]\.|[❖▪◼➢※])\s*/i;
const CONTENT_MARKER_PATTERN =
  /^(?:Suggestions|Suggestion|Resolution|Resolutions|Rationale|Original resolution|TRC Resolution of Taiwan GA|Incidental resolution)\s*:?\s*$/i;
const TOP_LEVEL_REFERENCE_PATTERN =
  /\b(?:WDC|TRC|Doctrines|doctrines|church practice|Church Practice|proposal|Proposal|Other business|Special motions|World Delegates Conference|Truth Research Conference)\b/;
const REFERENCE_CAPTURE_PATTERN = /\(([^()]*(?:WDC|TRC|Doctrines|doctrines|proposal|Proposal|business|motions|Conference)[^()]*)\)/i;

export function parseIaTrcResolutions(extractedText: string): IaTrcResolutionDocument {
  const lines = parseExtractedLines(extractedText);
  const sectionBoundaries = findSectionBoundaries(lines);
  const sections: IaTrcResolutionSection[] = [];
  const resolutions: IaTrcResolutionUnit[] = [];
  let resolutionIndex = 0;

  for (let sectionPosition = 0; sectionPosition < sectionBoundaries.length; sectionPosition += 1) {
    const boundary = sectionBoundaries[sectionPosition];
    const nextBoundary = sectionBoundaries[sectionPosition + 1];
    const sectionLines = lines.slice(boundary.lineIndex, nextBoundary?.lineIndex);
    const resolutionBoundaries = findResolutionBoundaries(sectionLines);
    const section: IaTrcResolutionSection = {
      sectionIndex: sectionPosition,
      section_id: boundary.section_id,
      section_title: boundary.section_title,
      pageStart: firstPage(sectionLines),
      pageEnd: lastPage(sectionLines),
      resolutions: []
    };

    for (let localPosition = 0; localPosition < resolutionBoundaries.length; localPosition += 1) {
      const resolutionBoundary = resolutionBoundaries[localPosition];
      const resolutionLines = stripTrailingBlankLines(
        sectionLines.slice(resolutionBoundary.lineIndex, resolutionBoundaries[localPosition + 1]?.lineIndex)
      );

      if (resolutionLines.length === 0) {
        continue;
      }

      const resolution: IaTrcResolutionUnit = {
        resolutionIndex,
        sectionIndex: section.sectionIndex,
        resolutionLocalIndex: localPosition,
        resolution_id: `${boundary.section_id}-${resolutionBoundary.localIndex}`,
        resolution_title: resolutionBoundary.title,
        source_reference: resolutionBoundary.sourceReference,
        pageStart: firstPage(resolutionLines),
        pageEnd: lastPage(resolutionLines),
        text: linesToText(resolutionLines),
        hasResolution: hasResolutionMarker(resolutionLines)
      };

      section.resolutions.push(resolution);
      resolutions.push(resolution);
      resolutionIndex += 1;
    }

    sections.push(section);
  }

  return {
    documentTitle: DOCUMENT_TITLE,
    sections,
    resolutions,
    stats: {
      sectionsDetected: sections.length,
      resolutionsDetected: resolutions.length,
      chunksGenerated: resolutions.length
    }
  };
}

function parseExtractedLines(extractedText: string) {
  const lines: SourceLine[] = [];
  let page = 0;
  let lineOnPage = 0;

  for (const rawLine of extractedText.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n")) {
    const pageMatch = PAGE_MARKER_PATTERN.exec(rawLine.trim());

    if (pageMatch?.[1]) {
      page = Number(pageMatch[1]);
      lineOnPage = 0;
      continue;
    }

    lineOnPage += 1;
    const text = normalizeLine(rawLine);

    if (!text || isNonContentLine(text)) {
      continue;
    }

    lines.push({
      page,
      line: lineOnPage,
      text
    });
  }

  return lines;
}

function findSectionBoundaries(lines: SourceLine[]) {
  const boundaries: SectionBoundary[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];

    if (!line || line.page < 3) {
      continue;
    }

    const match = line.text.match(SECTION_HEADING_PATTERN);

    if (!match?.[1] || !match[2] || match[2].includes("....")) {
      continue;
    }

    boundaries.push({
      lineIndex: index,
      page: line.page,
      section_id: match[1],
      section_title: normalizeTitle(match[2])
    });
  }

  return boundaries;
}

function findResolutionBoundaries(sectionLines: SourceLine[]) {
  const boundaries: ResolutionBoundary[] = [];
  let expectedLocalIndex = 1;

  for (let index = 0; index < sectionLines.length; index += 1) {
    const line = sectionLines[index];
    const match = line?.text.match(NUMBERED_HEADING_PATTERN);

    if (!line || !match?.[1] || !match[2]) {
      continue;
    }

    const title = collectResolutionTitle(sectionLines, index, match[2]);
    const localIndex = Number(match[1]);

    if (!isTopLevelResolutionTitle(title) && localIndex !== expectedLocalIndex) {
      continue;
    }

    boundaries.push({
      lineIndex: index,
      page: line.page,
      localIndex,
      title: stripSourceReference(title),
      sourceReference: extractSourceReference(title)
    });
    expectedLocalIndex = localIndex + 1;
  }

  return boundaries;
}

function collectResolutionTitle(lines: SourceLine[], startIndex: number, firstLineTitle: string) {
  const titleParts = [firstLineTitle.trim()];

  for (let index = startIndex + 1; index < Math.min(lines.length, startIndex + 8); index += 1) {
    const line = lines[index];

    if (!line) {
      break;
    }

    if (isStructuralBoundary(line.text) && hasBalancedParentheses(titleParts.join(" "))) {
      break;
    }

    titleParts.push(line.text);

    if (REFERENCE_CAPTURE_PATTERN.test(titleParts.join(" "))) {
      break;
    }
  }

  return normalizeTitle(titleParts.join(" "));
}

function isStructuralBoundary(text: string) {
  return (
    CONTENT_MARKER_PATTERN.test(text) ||
    SECTION_HEADING_PATTERN.test(text) ||
    PAGE_FOOTER_PATTERN.test(text) ||
    NUMBERED_HEADING_PATTERN.test(text) ||
    CONTENT_LIST_PATTERN.test(text)
  );
}

function isTopLevelResolutionTitle(title: string) {
  return TOP_LEVEL_REFERENCE_PATTERN.test(title) && REFERENCE_CAPTURE_PATTERN.test(title);
}

function extractSourceReference(title: string) {
  return title.match(REFERENCE_CAPTURE_PATTERN)?.[1]?.trim() ?? null;
}

function stripSourceReference(title: string) {
  return normalizeTitle(title.replace(REFERENCE_CAPTURE_PATTERN, "").replace(/\s+\?+/g, "?"));
}

function hasResolutionMarker(lines: SourceLine[]) {
  return lines.some((line) => /^(?:Resolution|Resolutions|Original resolution|Incidental resolution)\s*:?\b/i.test(line.text));
}

function firstPage(lines: SourceLine[]) {
  return lines.find((line) => line.page > 0)?.page ?? 0;
}

function lastPage(lines: SourceLine[]) {
  return [...lines].reverse().find((line) => line.page > 0)?.page ?? 0;
}

function linesToText(lines: SourceLine[]) {
  return lines.map((line) => line.text).join("\n").trim();
}

function stripTrailingBlankLines(lines: SourceLine[]) {
  return lines.filter((line) => line.text.trim().length > 0);
}

function normalizeLine(rawLine: string) {
  return rawLine
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .trim();
}

function normalizeTitle(title: string) {
  return title.replace(/\s+/g, " ").replace(/\s+([,.;:)])/g, "$1").trim();
}

function isNonContentLine(text: string) {
  return CHAPTER_HEADER_PATTERN.test(text) || PAGE_FOOTER_PATTERN.test(text);
}

function hasBalancedParentheses(text: string) {
  let balance = 0;

  for (const character of text) {
    if (character === "(") {
      balance += 1;
    } else if (character === ")") {
      balance -= 1;
    }
  }

  return balance <= 0;
}
