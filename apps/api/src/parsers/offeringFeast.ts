export type OfferingFeastSection = {
  sectionIndex: number;
  section_id: string;
  section_title: string;
  pageStart: number;
  pageEnd: number;
  units: OfferingFeastUnit[];
};

export type OfferingFeastUnit = {
  unitIndex: number;
  sectionIndex: number;
  unitLocalIndex: number;
  unit_id: string;
  unit_title: string;
  pageStart: number;
  pageEnd: number;
  text: string;
};

export type OfferingFeastDocument = {
  documentTitle: string;
  sections: OfferingFeastSection[];
  units: OfferingFeastUnit[];
  stats: {
    sectionsDetected: number;
    unitsDetected: number;
    chunksGenerated: number;
  };
};

type SourceLine = {
  page: number;
  line: number;
  displayText: string;
  text: string;
};

type RomanBoundary = {
  lineIndex: number;
  page: number;
  section_id: string;
  section_title: string;
};

type UnitBoundary = {
  lineIndex: number;
  page: number;
  unit_id: string;
  unit_title: string;
};

const DOCUMENT_TITLE = "Offering and Feast";
const PAGE_MARKER_PATTERN = /^===== PAGE (\d+) =====$/;
const ROMAN_HEADING_PATTERN = /^([IVX]+)\.\s+(.+?)\s*:?\s*$/;
const LETTER_HEADING_PATTERN = /^([A-Z])\.\s+(.+?)\s*:?\s*$/;
const SECTION_SPLIT_IDS = new Set(["III", "IV", "V", "VI"]);

export function parseOfferingFeast(extractedText: string): OfferingFeastDocument {
  const lines = parseExtractedLines(extractedText);
  const sectionBoundaries = findSectionBoundaries(lines);
  const sections: OfferingFeastSection[] = [];
  const units: OfferingFeastUnit[] = [];
  let unitIndex = 0;

  for (let sectionPosition = 0; sectionPosition < sectionBoundaries.length; sectionPosition += 1) {
    const boundary = sectionBoundaries[sectionPosition];
    const nextBoundary = sectionBoundaries[sectionPosition + 1];
    const sectionLines = lines.slice(boundary.lineIndex, nextBoundary?.lineIndex);
    const section: OfferingFeastSection = {
      sectionIndex: sectionPosition,
      section_id: boundary.section_id,
      section_title: boundary.section_title,
      pageStart: firstPage(sectionLines),
      pageEnd: lastPage(sectionLines),
      units: []
    };
    const unitBoundaries = buildUnitBoundaries(sectionLines, boundary);

    for (let localPosition = 0; localPosition < unitBoundaries.length; localPosition += 1) {
      const unitBoundary = unitBoundaries[localPosition];
      const unitLines = sectionLines.slice(unitBoundary.lineIndex, unitBoundaries[localPosition + 1]?.lineIndex);
      const text = linesToText(unitLines);

      if (!text) {
        continue;
      }

      const unit: OfferingFeastUnit = {
        unitIndex,
        sectionIndex: section.sectionIndex,
        unitLocalIndex: localPosition,
        unit_id: unitBoundary.unit_id,
        unit_title: unitBoundary.unit_title,
        pageStart: firstPage(unitLines),
        pageEnd: lastPage(unitLines),
        text
      };

      section.units.push(unit);
      units.push(unit);
      unitIndex += 1;
    }

    sections.push(section);
  }

  return {
    documentTitle: DOCUMENT_TITLE,
    sections,
    units,
    stats: {
      sectionsDetected: sections.length,
      unitsDetected: units.length,
      chunksGenerated: units.length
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
    const displayText = normalizeDisplayLine(rawLine);
    const text = normalizeSearchLine(rawLine);

    if (!text || isNonContentLine(text)) {
      continue;
    }

    lines.push({
      page,
      line: lineOnPage,
      displayText,
      text
    });
  }

  return lines;
}

function findSectionBoundaries(lines: SourceLine[]) {
  const boundaries: RomanBoundary[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const match = line?.text.match(ROMAN_HEADING_PATTERN);

    if (!line || !match?.[1] || !match[2]) {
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

function buildUnitBoundaries(sectionLines: SourceLine[], sectionBoundary: RomanBoundary) {
  if (!SECTION_SPLIT_IDS.has(sectionBoundary.section_id)) {
    return [
      {
        lineIndex: 0,
        page: sectionBoundary.page,
        unit_id: sectionBoundary.section_id,
        unit_title: sectionBoundary.section_title
      }
    ];
  }

  const boundaries: UnitBoundary[] = [];
  let firstLetterBoundaryIndex: number | null = null;

  for (let index = 1; index < sectionLines.length; index += 1) {
    const line = sectionLines[index];
    const match = line?.text.match(LETTER_HEADING_PATTERN);

    if (!line || !match?.[1] || !match[2]) {
      continue;
    }

    firstLetterBoundaryIndex ??= index;
    boundaries.push({
      lineIndex: index,
      page: line.page,
      unit_id: `${sectionBoundary.section_id}.${match[1]}`,
      unit_title: normalizeTitle(match[2])
    });
  }

  if (firstLetterBoundaryIndex && hasContent(sectionLines.slice(0, firstLetterBoundaryIndex))) {
    boundaries.unshift({
      lineIndex: 0,
      page: sectionBoundary.page,
      unit_id: sectionBoundary.section_id,
      unit_title: sectionBoundary.section_title
    });
  }

  return boundaries.length > 0
    ? boundaries
    : [
        {
          lineIndex: 0,
          page: sectionBoundary.page,
          unit_id: sectionBoundary.section_id,
          unit_title: sectionBoundary.section_title
        }
      ];
}

function hasContent(lines: SourceLine[]) {
  return lines.some((line, index) => index > 0 && /\w/.test(line.text));
}

function firstPage(lines: SourceLine[]) {
  return lines.find((line) => line.page > 0)?.page ?? 0;
}

function lastPage(lines: SourceLine[]) {
  return [...lines].reverse().find((line) => line.page > 0)?.page ?? 0;
}

function linesToText(lines: SourceLine[]) {
  return lines.map((line) => line.displayText).join("\n").trim();
}

function isNonContentLine(text: string) {
  return /^Offerings and Feasts Page A-\d+$/i.test(text) || /^NYTS 2006, Baldwin Park, USA Jonathan Chou$/i.test(text);
}

function normalizeDisplayLine(rawLine: string) {
  return rawLine
    .replace(/\u00a0/g, " ")
    .replace(/\s+$/g, "")
    .trim();
}

function normalizeSearchLine(rawLine: string) {
  return normalizeDisplayLine(rawLine).replace(/^#{1,6}\s+/, "").trim();
}

function normalizeTitle(title: string) {
  return title.replace(/\s+/g, " ").replace(/\s+([,.;:)])/g, "$1").trim();
}
