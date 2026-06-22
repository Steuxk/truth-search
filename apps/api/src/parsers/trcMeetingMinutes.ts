export type TrcSectionType = "proposal" | "discussion" | "resolution" | "summary" | "unknown";

export type TrcChunkMetadata = {
  meeting_title: string;
  meeting_date: string | null;
  meeting_location: string | null;
  proposal_id: string | null;
  proposal_title: string | null;
  section_type: TrcSectionType;
};

export type TrcParsedChunk = {
  chunkIndex: number;
  heading: string | null;
  topic: string | null;
  text: string;
  excerpt: string;
  metadata: TrcChunkMetadata & {
    wordCount: number;
    pageStart: number;
    pageEnd: number;
    meetingIndex: number;
    proposalIndex: number;
    proposalLocalIndex: number;
    sectionIndex: number | null;
    chunkPart: number;
    chunkPartCount: number;
  };
};

export type TrcParsedSection = {
  sectionIndex: number;
  section_type: TrcSectionType;
  pageStart: number;
  pageEnd: number;
  text: string;
  marker: string | null;
};

export type TrcParsedProposal = {
  proposalIndex: number;
  meetingIndex: number;
  proposalLocalIndex: number;
  proposal_id: string | null;
  proposal_title: string | null;
  pageStart: number;
  pageEnd: number;
  text: string;
  sections: TrcParsedSection[];
  chunks: TrcParsedChunk[];
};

export type TrcParsedMeeting = {
  meetingIndex: number;
  meeting_title: string;
  meeting_date: string | null;
  meeting_location: string | null;
  pageStart: number;
  pageEnd: number;
  proposals: TrcParsedProposal[];
};

export type TrcParserStats = {
  meetingsDetected: number;
  proposalsDetected: number;
  resolutionsDetected: number;
  chunksGenerated: number;
};

export type TrcParsedDocument = {
  documentTitle: string;
  meetings: TrcParsedMeeting[];
  proposals: TrcParsedProposal[];
  chunks: TrcParsedChunk[];
  stats: TrcParserStats;
};

type SourceLine = {
  page: number;
  line: number;
  raw: string;
  text: string;
};

type MeetingBoundary = {
  lineIndex: number;
  page: number;
  title: string;
};

type ProposalBoundary = {
  lineIndex: number;
  page: number;
  proposal_id: string | null;
  proposal_title: string | null;
  kind: "proposal" | "lettered_issue" | "numbered_issue" | "roman_issue" | "discussion_items";
};

type SectionBoundary = {
  lineIndex: number;
  section_type: TrcSectionType;
  marker: string | null;
};

const MAX_CHUNK_WORDS = 1000;
const EXCERPT_WORDS = 45;

const MEETING_TITLE_PATTERNS = [
  /^MINUTES OF THE TRUTH RESEARCH COMMITTEE MEETING$/i,
  /^MEETING MINUTES OF THE USGA TRUTH RESEARCH COMMITTEE$/i,
  /^MINUTES OF THE FIRST TRUTH RESEARCH CONFERENCE$/i,
  /^MINUTES OF THE SECOND TRUTH RESEARCH CONFERENCE$/i
];

const TR_PROPOSAL_PATTERN = /^(?:PROPOSAL|PROPOSRL)\s+(TR\s*\d{3})\s*:?\s*(.*)$/i;
const NUMBERED_PROPOSAL_PATTERN = /^(?:\d+\.\s*)?Proposal\s*#\s*(\d+)\s*:?\s*(.*)$/i;
const ISSUE_PATTERN = /^(\d+(?:-\d+)?)\.?\s+(.+)$/;
const LETTERED_ISSUE_PATTERN = /^([A-Z])\.\s+(.+)$/;
const ROMAN_ISSUE_PATTERN = /^(I|II|III|IV|V|VI|VII|VIII|IX|X)\.\s+(.+)$/;
const ITEMS_OF_DISCUSSION_PATTERN = /^Items of Discussion\s*:/i;
const SECTION_MARKER_PATTERN =
  /^(Discussion and Resolution|Items of Discussion|Resolution|Resolutions|Resolved|Conclusion|Suggestion|Discussion|SPECIAL ISSUE)\s*:/i;
const DATE_LABEL_PATTERN = /\bDate\s*:\s*(.+)$/i;
const LOCATION_LABEL_PATTERN = /\b(?:Location|Venue|Place)\s*:\s*(.+)$/i;
const MONTH_DATE_PATTERN =
  /\b(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan\.?|Feb\.?|Mar\.?|Apr\.?|Jun\.?|Jul\.?|Aug\.?|Sep\.?|Sept\.?|Oct\.?|Nov\.?|Dec\.?)\s+\d{1,2}(?:\s*-\s*\d{1,2})?\s*,\s*\d{4}\b/i;
const DAY_MONTH_DATE_PATTERN =
  /\b\d{1,2}(?:st|nd|rd|th)?\s*(?:-|–|~|to)?\s*\d{0,2}(?:st|nd|rd|th)?\s*(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan\.?|Feb\.?|Mar\.?|Apr\.?|Jun\.?|Jul\.?|Aug\.?|Sep\.?|Sept\.?|Oct\.?|Nov\.?|Dec\.?)\s*,?\s*\d{4}\b/i;
const NUMERIC_DATE_PATTERN = /\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/;

export function parseTrcMeetingMinutes(extractedText: string): TrcParsedDocument {
  const lines = parseExtractedLines(extractedText);
  const meetingBoundaries = findMeetingBoundaries(lines);
  const meetings: TrcParsedMeeting[] = [];
  const proposals: TrcParsedProposal[] = [];
  const chunks: TrcParsedChunk[] = [];
  let proposalIndex = 0;
  let chunkIndex = 0;

  for (let meetingPosition = 0; meetingPosition < meetingBoundaries.length; meetingPosition += 1) {
    const boundary = meetingBoundaries[meetingPosition];
    const nextBoundary = meetingBoundaries[meetingPosition + 1];
    const meetingLines = lines.slice(boundary.lineIndex, nextBoundary?.lineIndex);
    const metadata = extractMeetingMetadata(meetingLines, boundary.title);
    const proposalBoundaries = findProposalBoundaries(meetingLines);
    const meeting: TrcParsedMeeting = {
      meetingIndex: meetingPosition,
      meeting_title: boundary.title,
      meeting_date: metadata.meeting_date,
      meeting_location: metadata.meeting_location,
      pageStart: firstPage(meetingLines),
      pageEnd: lastPage(meetingLines),
      proposals: []
    };

    const proposalSlices =
      proposalBoundaries.length > 0
        ? proposalBoundaries.map((proposalBoundary, index) => ({
            boundary: proposalBoundary,
            lines: meetingLines.slice(proposalBoundary.lineIndex, proposalBoundaries[index + 1]?.lineIndex)
          }))
        : buildFallbackProposalSlices(meetingLines, metadata.contentStartLineIndex);

    for (let localIndex = 0; localIndex < proposalSlices.length; localIndex += 1) {
      const proposalSlice = proposalSlices[localIndex];
      const proposalLines = stripTrailingBlankLines(proposalSlice.lines);

      if (proposalLines.length === 0 || isOnlyMeetingMetadata(proposalLines)) {
        continue;
      }

      const proposalTitle = proposalSlice.boundary.proposal_title ?? inferProposalTitle(proposalLines);
      const proposal: TrcParsedProposal = {
        proposalIndex,
        meetingIndex: meeting.meetingIndex,
        proposalLocalIndex: localIndex,
        proposal_id: proposalSlice.boundary.proposal_id,
        proposal_title: proposalTitle,
        pageStart: firstPage(proposalLines),
        pageEnd: lastPage(proposalLines),
        text: linesToText(proposalLines),
        sections: parseSections(proposalLines),
        chunks: []
      };

      const proposalChunks = buildChunksForProposal(proposal, meeting, chunkIndex);
      chunkIndex += proposalChunks.length;
      proposal.chunks = proposalChunks;
      chunks.push(...proposalChunks);
      meeting.proposals.push(proposal);
      proposals.push(proposal);
      proposalIndex += 1;
    }

    meetings.push(meeting);
  }

  return {
    documentTitle: "1988-2025 USGA TRC Meeting Minutes (English)",
    meetings,
    proposals,
    chunks,
    stats: {
      meetingsDetected: meetings.length,
      proposalsDetected: proposals.length,
      resolutionsDetected: proposals.reduce(
        (count, proposal) => count + proposal.sections.filter((section) => section.section_type === "resolution").length,
        0
      ),
      chunksGenerated: chunks.length
    }
  };
}

function parseExtractedLines(extractedText: string) {
  const lines: SourceLine[] = [];
  let page = 0;
  let lineOnPage = 0;

  for (const rawLine of extractedText.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n")) {
    const pageMatch = /^===== PAGE (\d+) =====$/.exec(rawLine.trim());

    if (pageMatch?.[1]) {
      page = Number(pageMatch[1]);
      lineOnPage = 0;
      continue;
    }

    lineOnPage += 1;
    const text = normalizeLine(rawLine);

    if (!text || isFooterLine(text)) {
      continue;
    }

    lines.push({
      page,
      line: lineOnPage,
      raw: rawLine.trimEnd(),
      text
    });
  }

  return lines;
}

function findMeetingBoundaries(lines: SourceLine[]) {
  const boundaries: MeetingBoundary[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];

    if (!line) {
      continue;
    }

    if (MEETING_TITLE_PATTERNS.some((pattern) => pattern.test(line.text))) {
      boundaries.push({
        lineIndex: index,
        page: line.page,
        title: line.text
      });
    }
  }

  return boundaries;
}

function extractMeetingMetadata(meetingLines: SourceLine[], meetingTitle: string) {
  const metadataWindow = meetingLines.slice(0, 24);
  const dateLine = metadataWindow.find((line) => DATE_LABEL_PATTERN.test(line.text));
  const locationLine = metadataWindow.find((line) => LOCATION_LABEL_PATTERN.test(line.text));
  const fallbackDateLine = metadataWindow.find((line) => firstDateLike(line.text));
  const contentStartLineIndex = Math.max(
    1,
    meetingLines.findIndex((line) => isProposalBoundary(line) || isLikelyIssueBoundary(line))
  );

  return {
    meeting_title: meetingTitle,
    meeting_date: dateLine?.text.match(DATE_LABEL_PATTERN)?.[1]?.trim() ?? firstDateLike(fallbackDateLine?.text ?? "") ?? null,
    meeting_location: locationLine?.text.match(LOCATION_LABEL_PATTERN)?.[1]?.trim() ?? null,
    contentStartLineIndex: contentStartLineIndex === -1 ? metadataWindow.length : contentStartLineIndex
  };
}

function findProposalBoundaries(meetingLines: SourceLine[]) {
  const boundaries: ProposalBoundary[] = [];

  for (let index = 0; index < meetingLines.length; index += 1) {
    const line = meetingLines[index];

    if (!line) {
      continue;
    }

    const proposal = parseProposalMarker(line);

    if (proposal) {
      boundaries.push({
        lineIndex: index,
        page: line.page,
        proposal_id: proposal.proposal_id,
        proposal_title: collectProposalTitle(meetingLines, index, proposal.proposal_title),
        kind: "proposal"
      });
    }
  }

  if (boundaries.length > 0) {
    return boundaries;
  }

  const discussionItemsIndex = meetingLines.findIndex((line) => ITEMS_OF_DISCUSSION_PATTERN.test(line.text));

  if (discussionItemsIndex !== -1) {
    return [
      {
        lineIndex: discussionItemsIndex,
        page: meetingLines[discussionItemsIndex]?.page ?? firstPage(meetingLines),
        proposal_id: null,
        proposal_title: "Items of Discussion",
        kind: "discussion_items"
      }
    ];
  }

  for (let index = 0; index < meetingLines.length; index += 1) {
    const line = meetingLines[index];

    if (!line || index < 8 || !isLikelyRomanIssueBoundary(line)) {
      continue;
    }

    boundaries.push({
      lineIndex: index,
      page: line.page,
      proposal_id: null,
      proposal_title: collectProposalTitle(meetingLines, index, stripRomanIssueMarker(line.text)),
      kind: "roman_issue"
    });
  }

  if (boundaries.length > 0) {
    return boundaries;
  }

  for (let index = 0; index < meetingLines.length; index += 1) {
    const line = meetingLines[index];

    if (!line || index < 8 || !isLikelyIssueBoundary(line) || !hasSectionMarkerBeforeNextNumberedIssue(meetingLines, index)) {
      continue;
    }

    boundaries.push({
      lineIndex: index,
      page: line.page,
      proposal_id: null,
      proposal_title: collectProposalTitle(meetingLines, index, stripIssueMarker(line.text)),
      kind: "numbered_issue"
    });
  }

  if (boundaries.length > 0) {
    return boundaries;
  }

  for (let index = 0; index < meetingLines.length; index += 1) {
    const line = meetingLines[index];

    if (!line || index < 8 || !isLikelyLetteredIssueBoundary(line)) {
      continue;
    }

    boundaries.push({
      lineIndex: index,
      page: line.page,
      proposal_id: null,
      proposal_title: collectProposalTitle(meetingLines, index, stripLetteredIssueMarker(line.text)),
      kind: "lettered_issue"
    });
  }

  return boundaries;
}

function buildFallbackProposalSlices(meetingLines: SourceLine[], contentStartLineIndex: number) {
  const contentLines = stripLeadingMetadata(meetingLines.slice(contentStartLineIndex));

  if (contentLines.length === 0) {
    return [];
  }

  return [
    {
      boundary: {
        lineIndex: 0,
        page: firstPage(contentLines),
        proposal_id: null,
        proposal_title: inferProposalTitle(contentLines),
        kind: "numbered_issue" as const
      },
      lines: contentLines
    }
  ];
}

function parseProposalMarker(line: SourceLine) {
  const trMatch = line.text.match(TR_PROPOSAL_PATTERN);

  if (trMatch?.[1]) {
    return {
      proposal_id: trMatch[1].replace(/\s+/g, "").toUpperCase(),
      proposal_title: trMatch[2]?.trim() || null
    };
  }

  const numberedMatch = line.text.match(NUMBERED_PROPOSAL_PATTERN);

  if (numberedMatch?.[1]) {
    return {
      proposal_id: `Proposal #${numberedMatch[1]}`,
      proposal_title: numberedMatch[2]?.trim() || null
    };
  }

  return null;
}

function collectProposalTitle(lines: SourceLine[], startIndex: number, firstLineTitle: string | null) {
  const titleParts = firstLineTitle ? [firstLineTitle] : [];

  if (firstLineTitle && isLikelyRomanIssueBoundary(lines[startIndex])) {
    return firstLineTitle;
  }

  if (firstLineTitle && isMostlyUppercase(firstLineTitle)) {
    return firstLineTitle;
  }

  for (let index = startIndex + 1; index < Math.min(lines.length, startIndex + 5); index += 1) {
    const line = lines[index];

    if (
      !line ||
      isStructuralLine(line.text) ||
      parseSectionMarker(line.text) ||
      isProposalBoundary(line) ||
      isLikelyIssueBoundary(line) ||
      isLikelyRomanIssueBoundary(line) ||
      isLikelyLetteredIssueBoundary(line)
    ) {
      break;
    }

    if (line.text.length > 180) {
      break;
    }

    titleParts.push(line.text);
  }

  const title = normalizeTitle(titleParts.join(" "));
  return title || null;
}

function parseSections(proposalLines: SourceLine[]) {
  const boundaries: SectionBoundary[] = [];

  for (let index = 0; index < proposalLines.length; index += 1) {
    const marker = parseSectionMarker(proposalLines[index]?.text ?? "");

    if (marker) {
      boundaries.push({
        lineIndex: index,
        section_type: marker.section_type,
        marker: marker.marker
      });
    }
  }

  if (boundaries.length === 0 || boundaries[0]?.lineIndex !== 0) {
    boundaries.unshift({
      lineIndex: 0,
      section_type: "proposal",
      marker: null
    });
  }

  return boundaries.map((boundary, sectionIndex): TrcParsedSection => {
    const sectionLines = proposalLines.slice(boundary.lineIndex, boundaries[sectionIndex + 1]?.lineIndex);
    return {
      sectionIndex,
      section_type: boundary.section_type,
      pageStart: firstPage(sectionLines),
      pageEnd: lastPage(sectionLines),
      text: linesToText(sectionLines),
      marker: boundary.marker
    };
  });
}

function parseSectionMarker(text: string): { section_type: TrcSectionType; marker: string } | null {
  const match = text.match(SECTION_MARKER_PATTERN);
  const marker = match?.[1];

  if (!marker) {
    return null;
  }

  if (/resolution|resolved|conclusion/i.test(marker)) {
    return { section_type: "resolution", marker };
  }

  if (/discussion|items of discussion|further study|suggestion/i.test(marker)) {
    return { section_type: "discussion", marker };
  }

  if (/special issue/i.test(marker)) {
    return { section_type: "summary", marker };
  }

  return { section_type: "unknown", marker };
}

function buildChunksForProposal(proposal: TrcParsedProposal, meeting: TrcParsedMeeting, startChunkIndex: number) {
  const proposalWordCount = countWords(proposal.text);

  if (proposalWordCount <= MAX_CHUNK_WORDS) {
    return [
      buildChunk({
        chunkIndex: startChunkIndex,
        meeting,
        proposal,
        section: null,
        section_type: "proposal",
        text: proposal.text,
        pageStart: proposal.pageStart,
        pageEnd: proposal.pageEnd,
        chunkPart: 1,
        chunkPartCount: 1
      })
    ];
  }

  const chunkDrafts: Array<{
    section: TrcParsedSection | null;
    section_type: TrcSectionType;
    text: string;
    pageStart: number;
    pageEnd: number;
  }> = [];

  for (const section of proposal.sections) {
    for (const part of splitTextAtWordLimit(section.text, MAX_CHUNK_WORDS)) {
      chunkDrafts.push({
        section,
        section_type: section.section_type,
        text: part,
        pageStart: section.pageStart,
        pageEnd: section.pageEnd
      });
    }
  }

  return chunkDrafts.map((draft, index) =>
    buildChunk({
      chunkIndex: startChunkIndex + index,
      meeting,
      proposal,
      section: draft.section,
      section_type: draft.section_type,
      text: draft.text,
      pageStart: draft.pageStart,
      pageEnd: draft.pageEnd,
      chunkPart: index + 1,
      chunkPartCount: chunkDrafts.length
    })
  );
}

function buildChunk(options: {
  chunkIndex: number;
  meeting: TrcParsedMeeting;
  proposal: TrcParsedProposal;
  section: TrcParsedSection | null;
  section_type: TrcSectionType;
  text: string;
  pageStart: number;
  pageEnd: number;
  chunkPart: number;
  chunkPartCount: number;
}): TrcParsedChunk {
  const heading = options.proposal.proposal_title ?? options.proposal.proposal_id ?? options.meeting.meeting_title;

  return {
    chunkIndex: options.chunkIndex,
    heading,
    topic: heading,
    text: options.text,
    excerpt: createExcerpt(options.text),
    metadata: {
      meeting_title: options.meeting.meeting_title,
      meeting_date: options.meeting.meeting_date,
      meeting_location: options.meeting.meeting_location,
      proposal_id: options.proposal.proposal_id,
      proposal_title: options.proposal.proposal_title,
      section_type: options.section_type,
      wordCount: countWords(options.text),
      pageStart: options.pageStart,
      pageEnd: options.pageEnd,
      meetingIndex: options.meeting.meetingIndex,
      proposalIndex: options.proposal.proposalIndex,
      proposalLocalIndex: options.proposal.proposalLocalIndex,
      sectionIndex: options.section?.sectionIndex ?? null,
      chunkPart: options.chunkPart,
      chunkPartCount: options.chunkPartCount
    }
  };
}

function splitTextAtWordLimit(text: string, maxWords: number) {
  const paragraphs = text
    .split(/\n\s*\n/g)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const chunks: string[] = [];
  let current: string[] = [];
  let currentWordCount = 0;

  for (const paragraph of paragraphs) {
    const paragraphWordCount = countWords(paragraph);

    if (paragraphWordCount > maxWords) {
      if (current.length > 0) {
        chunks.push(current.join("\n\n"));
        current = [];
        currentWordCount = 0;
      }

      const words = paragraph.split(/\s+/).filter(Boolean);

      for (let index = 0; index < words.length; index += maxWords) {
        chunks.push(words.slice(index, index + maxWords).join(" "));
      }

      continue;
    }

    if (currentWordCount + paragraphWordCount > maxWords && current.length > 0) {
      chunks.push(current.join("\n\n"));
      current = [];
      currentWordCount = 0;
    }

    current.push(paragraph);
    currentWordCount += paragraphWordCount;
  }

  if (current.length > 0) {
    chunks.push(current.join("\n\n"));
  }

  return chunks.length > 0 ? chunks : [text];
}

function isProposalBoundary(line: SourceLine) {
  return TR_PROPOSAL_PATTERN.test(line.text) || NUMBERED_PROPOSAL_PATTERN.test(line.text);
}

function isLikelyIssueBoundary(line: SourceLine) {
  if (isStructuralLine(line.text) || isFooterLine(line.text)) {
    return false;
  }

  if (!ISSUE_PATTERN.test(line.text)) {
    return false;
  }

  return (
    line.text.length >= 12 &&
    line.text.length <= 240 &&
    !/^(\d+\.)?\s*(Date|Location|Chairman|Recorder|Attendees?|Members|Time)\b/i.test(line.text)
  );
}

function hasSectionMarkerBeforeNextNumberedIssue(lines: SourceLine[], startIndex: number) {
  for (let index = startIndex + 1; index < lines.length; index += 1) {
    const line = lines[index];

    if (!line) {
      continue;
    }

    if (parseSectionMarker(line.text)) {
      return true;
    }

    if (isLikelyIssueBoundary(line)) {
      return false;
    }

    if (
      isProposalBoundary(line) ||
      isLikelyRomanIssueBoundary(line) ||
      isLikelyLetteredIssueBoundary(line) ||
      MEETING_TITLE_PATTERNS.some((pattern) => pattern.test(line.text))
    ) {
      return false;
    }
  }

  return false;
}

function isLikelyLetteredIssueBoundary(line: SourceLine) {
  if (isStructuralLine(line.text) || isFooterLine(line.text)) {
    return false;
  }

  const match = line.text.match(LETTERED_ISSUE_PATTERN);

  if (!match?.[2]) {
    return false;
  }

  const title = match[2].trim();
  return title.length >= 12 && title.length <= 260;
}

function isLikelyRomanIssueBoundary(line: SourceLine) {
  if (isStructuralLine(line.text) || isFooterLine(line.text)) {
    return false;
  }

  const match = line.text.match(ROMAN_ISSUE_PATTERN);

  if (!match?.[2]) {
    return false;
  }

  const title = match[2].trim();

  if (isLikelyServiceProgramLine(title)) {
    return false;
  }

  return title.length >= 12 && title.length <= 260;
}

function isMostlyUppercase(text: string) {
  const letters = text.replace(/[^A-Za-z]/g, "");
  return letters.length > 0 && [...letters].filter((letter) => letter === letter.toUpperCase()).length / letters.length > 0.75;
}

function stripIssueMarker(text: string) {
  return text.replace(/^\d+(?:-\d+)?\.?\s+/, "").trim();
}

function stripLetteredIssueMarker(text: string) {
  return text.replace(/^[A-Z]\.\s+/, "").trim();
}

function stripRomanIssueMarker(text: string) {
  return text.replace(/^(?:I|II|III|IV|V|VI|VII|VIII|IX|X)\.\s+/, "").trim();
}

function normalizeTitle(text: string) {
  return text.replace(/-\s+/g, "-").replace(/\s+/g, " ").trim();
}

function isLikelyServiceProgramLine(text: string) {
  return /^(?:service begins|hymn|hymn singing|sing hymn|prayer|sermon|service ends|service concluded|amen\b)/i.test(text);
}

function isStructuralLine(text: string) {
  return /^(Date|Location|Venue|Chairman|Recorder|Attendees?|Members|PROPOSER|Proposal & Resolution)\s*:/i.test(text);
}

function isOnlyMeetingMetadata(lines: SourceLine[]) {
  return lines.every((line) => isStructuralLine(line.text) || MEETING_TITLE_PATTERNS.some((pattern) => pattern.test(line.text)));
}

function stripLeadingMetadata(lines: SourceLine[]) {
  const firstContentIndex = lines.findIndex((line) => !isStructuralLine(line.text) && !MEETING_TITLE_PATTERNS.some((pattern) => pattern.test(line.text)));
  return firstContentIndex === -1 ? [] : lines.slice(firstContentIndex);
}

function stripTrailingBlankLines(lines: SourceLine[]) {
  return lines.filter((line) => line.text.trim());
}

function inferProposalTitle(lines: SourceLine[]) {
  const firstMeaningfulLine = lines.find((line) => !isStructuralLine(line.text) && !MEETING_TITLE_PATTERNS.some((pattern) => pattern.test(line.text)));
  return firstMeaningfulLine?.text.slice(0, 220) ?? null;
}

function firstDateLike(text: string) {
  return (
    text.match(MONTH_DATE_PATTERN)?.[0]?.trim() ??
    text.match(DAY_MONTH_DATE_PATTERN)?.[0]?.trim() ??
    text.match(NUMERIC_DATE_PATTERN)?.[0]?.trim() ??
    null
  );
}

function linesToText(lines: SourceLine[]) {
  return lines
    .map((line) => line.text)
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function normalizeLine(line: string) {
  return line.replace(/\s+/g, " ").trim();
}

function isFooterLine(text: string) {
  return (
    /^\d{4}\s+TRC\b.*\s+\d+\s*$/.test(text) ||
    /^\d{4}\s+TRCmm\b.*\s+\d+\s*$/.test(text) ||
    /^TRC mm\b.*\bPage\s+\d+/i.test(text) ||
    /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(text) ||
    /^[IVX]+$/.test(text)
  );
}

function firstPage(lines: SourceLine[]) {
  return lines[0]?.page ?? 0;
}

function lastPage(lines: SourceLine[]) {
  return lines[lines.length - 1]?.page ?? 0;
}

function createExcerpt(text: string) {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const excerpt = words.slice(0, EXCERPT_WORDS).join(" ");
  return words.length > EXCERPT_WORDS ? `${excerpt}...` : excerpt;
}

function countWords(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}
