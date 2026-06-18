export type TextChunk = {
  chunkIndex: number;
  heading: string | null;
  topic: string | null;
  text: string;
  excerpt: string;
  metadata: {
    wordCount: number;
    paragraphCount: number;
    headingLevel?: number;
  };
};

type ParagraphUnit = {
  heading: string | null;
  headingLevel?: number;
  paragraphs: string[];
};

const MIN_TARGET_WORDS = 300;
const MAX_TARGET_WORDS = 800;
const EXCERPT_WORDS = 45;

export function chunkText(rawText: string): TextChunk[] {
  const normalizedText = normalizeText(rawText);
  const headingSections = splitByMarkdownHeadings(normalizedText);
  const units = headingSections.length > 0 ? headingSections : splitByParagraphs(normalizedText);
  const chunks: Omit<TextChunk, "chunkIndex">[] = [];

  for (const unit of units) {
    chunks.push(...chunkParagraphUnit(unit));
  }

  return chunks.map((chunk, index) => ({
    ...chunk,
    chunkIndex: index
  }));
}

function normalizeText(text: string) {
  return text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
}

function splitByMarkdownHeadings(text: string): ParagraphUnit[] {
  const lines = text.split("\n");
  const sections: ParagraphUnit[] = [];
  let current: ParagraphUnit | undefined;
  let sawHeading = false;

  for (const line of lines) {
    const headingMatch = /^(#{1,6})\s+(.+?)\s*$/.exec(line);

    if (headingMatch) {
      sawHeading = true;
      if (current) {
        current.paragraphs = paragraphsFromText(current.paragraphs.join("\n"));
        sections.push(current);
      }

      current = {
        heading: stripMarkdownInline(headingMatch[2] ?? "").trim(),
        headingLevel: headingMatch[1]?.length,
        paragraphs: []
      };
      continue;
    }

    if (!current) {
      current = {
        heading: null,
        paragraphs: []
      };
    }

    current.paragraphs.push(line);
  }

  if (current) {
    current.paragraphs = paragraphsFromText(current.paragraphs.join("\n"));
    sections.push(current);
  }

  return sawHeading ? sections.filter((section) => section.paragraphs.length > 0 || section.heading) : [];
}

function splitByParagraphs(text: string): ParagraphUnit[] {
  const paragraphs = paragraphsFromText(text);

  if (paragraphs.length === 0) {
    return [];
  }

  return [
    {
      heading: inferPlainTextHeading(paragraphs),
      paragraphs
    }
  ];
}

function paragraphsFromText(text: string) {
  return text
    .split(/\n\s*\n/g)
    .map((paragraph) => paragraph.replace(/[ \t]+\n/g, "\n").trim())
    .filter(Boolean);
}

function chunkParagraphUnit(unit: ParagraphUnit): Omit<TextChunk, "chunkIndex">[] {
  const chunks: Omit<TextChunk, "chunkIndex">[] = [];
  let currentParagraphs: string[] = [];
  let currentWordCount = 0;

  for (const paragraph of unit.paragraphs) {
    const paragraphWordCount = countWords(paragraph);

    if (paragraphWordCount > MAX_TARGET_WORDS) {
      if (currentParagraphs.length > 0) {
        chunks.push(buildChunk(unit, currentParagraphs));
        currentParagraphs = [];
        currentWordCount = 0;
      }

      for (const part of splitLongParagraph(paragraph)) {
        chunks.push(buildChunk(unit, [part]));
      }
      continue;
    }

    const wouldExceedMax = currentWordCount + paragraphWordCount > MAX_TARGET_WORDS;
    const hasEnoughWords = currentWordCount >= MIN_TARGET_WORDS;

    if (wouldExceedMax && hasEnoughWords) {
      chunks.push(buildChunk(unit, currentParagraphs));
      currentParagraphs = [];
      currentWordCount = 0;
    }

    currentParagraphs.push(paragraph);
    currentWordCount += paragraphWordCount;
  }

  if (currentParagraphs.length > 0) {
    chunks.push(buildChunk(unit, currentParagraphs));
  }

  return chunks;
}

function splitLongParagraph(paragraph: string) {
  const words = paragraph.split(/\s+/).filter(Boolean);
  const chunks: string[] = [];

  for (let index = 0; index < words.length; index += MAX_TARGET_WORDS) {
    chunks.push(words.slice(index, index + MAX_TARGET_WORDS).join(" "));
  }

  return chunks;
}

function buildChunk(unit: ParagraphUnit, paragraphs: string[]): Omit<TextChunk, "chunkIndex"> {
  const text = paragraphs.join("\n\n").trim();
  const wordCount = countWords(text);

  return {
    heading: unit.heading,
    topic: unit.heading,
    text,
    excerpt: createExcerpt(text),
    metadata: {
      wordCount,
      paragraphCount: paragraphs.length,
      ...(unit.headingLevel ? { headingLevel: unit.headingLevel } : {})
    }
  };
}

function createExcerpt(text: string) {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const excerpt = words.slice(0, EXCERPT_WORDS).join(" ");
  return words.length > EXCERPT_WORDS ? `${excerpt}...` : excerpt;
}

function countWords(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function inferPlainTextHeading(paragraphs: string[]) {
  const firstParagraph = paragraphs[0];

  if (!firstParagraph) {
    return null;
  }

  const normalizedParagraph = firstParagraph.replace(/\s+/g, " ").trim();
  return normalizedParagraph ? stripMarkdownInline(normalizedParagraph).slice(0, 160) : null;
}

function stripMarkdownInline(text: string) {
  return text
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
}
