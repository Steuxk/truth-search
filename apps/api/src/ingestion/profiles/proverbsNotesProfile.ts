import { normalizeBibleBookName } from "@truth-search/shared";
import { parseAiTranslationMarkdown } from "./tjcSgBibleReadingProfile.js";

export const PROVERBS_NOTES_PROFILE = "pastor_proverbs_notes" as const;
export const PROVERBS_NOTES_SOURCE_URL =
  "https://docs.google.com/document/d/19W1PukUuCGPVm3rjuhLoCN4MiBETILRlqoyoh4fq_xk/edit?usp=sharing";
export const PROVERBS_NOTES_SOURCE_LABEL = "Pr.'s note";

export const PROVERBS_NOTES_SOURCE_METADATA = {
  source_type: "pastor_note",
  source_name: PROVERBS_NOTES_SOURCE_LABEL,
  source_label: PROVERBS_NOTES_SOURCE_LABEL
} as const;

export type ProverbsNotesSource = {
  rawMarkdown: string;
  sourceFilePath: string;
  sourceFileName: string;
  sourceUrl?: string | null;
  translations?: Partial<Record<number, string>>;
};

export type ProverbsNotesDocument = {
  profile: typeof PROVERBS_NOTES_PROFILE;
  title: string;
  documentType: "pastor_notes";
  sourceFileName: string;
  sourceFilePath: string;
  sourceUrl: string | null;
  chunks: Array<{
    chunkIndex: number;
    chunkText: string;
    heading: string;
    topic: string;
    excerpt: string;
    aiTranslationHeading: string | null;
    aiTranslationText: string | null;
    aiTranslationLanguage: string | null;
    metadata: Record<string, unknown>;
  }>;
};

const FIRST_CHAPTER = 5;
const LAST_CHAPTER = 31;
const EXCLUDED_CHAPTERS = new Set([17]);
const EXPECTED_CHAPTERS = Array.from(
  { length: LAST_CHAPTER - FIRST_CHAPTER + 1 },
  (_, index) => FIRST_CHAPTER + index
).filter((chapter) => !EXCLUDED_CHAPTERS.has(chapter));

export function parseProverbsNotesProfile(source: ProverbsNotesSource): ProverbsNotesDocument {
  const paragraphs = extractParagraphs(source.rawMarkdown);
  const chapterParagraphs = new Map<number, NoteParagraph[]>();
  let currentChapter: number | null = null;

  for (const paragraph of paragraphs) {
    const chapter = parseChapterHeading(paragraph);

    if (chapter !== null) {
      currentChapter = EXPECTED_CHAPTERS.includes(chapter) ? chapter : null;

      if (currentChapter !== null && !chapterParagraphs.has(currentChapter)) {
        chapterParagraphs.set(currentChapter, []);
      }

      continue;
    }

    if (currentChapter !== null) {
      chapterParagraphs.get(currentChapter)?.push(paragraph);
    }
  }

  const missingChapters = EXPECTED_CHAPTERS.filter((chapter) => (chapterParagraphs.get(chapter)?.length ?? 0) === 0);

  if (missingChapters.length > 0) {
    throw new Error(`Proverbs note Markdown is missing chapter content for: ${missingChapters.join(", ")}`);
  }

  const sourceUrl = source.sourceUrl ?? PROVERBS_NOTES_SOURCE_URL;
  const chapters = [...chapterParagraphs.entries()].sort(([left], [right]) => left - right);

  return {
    profile: PROVERBS_NOTES_PROFILE,
    title: "Proverbs 5-31 (Chinese) - Pr.'s note",
    documentType: "pastor_notes",
    sourceFileName: source.sourceFileName,
    sourceFilePath: source.sourceFilePath,
    sourceUrl,
    chunks: chapters.map(([chapter, contentParagraphs], chunkIndex) => {
      const chunkText = formatNoteParagraphs(contentParagraphs);
      const heading = `箴言第${chapter}章`;
      const topic = `Proverbs ${chapter}`;
      const translation = parseAiTranslationMarkdown(source.translations?.[chapter]);
      const formattedTranslationText = translation?.text ? formatTranslationMarkdown(translation.text) : null;

      return {
        chunkIndex,
        chunkText,
        heading,
        topic,
        excerpt: createExcerpt(chunkText),
        aiTranslationHeading: translation?.heading ?? null,
        aiTranslationText: formattedTranslationText,
        aiTranslationLanguage: translation ? "en" : null,
        metadata: {
          profile: PROVERBS_NOTES_PROFILE,
          ...PROVERBS_NOTES_SOURCE_METADATA,
          source_line: `${PROVERBS_NOTES_SOURCE_LABEL}, Proverbs ${chapter}`,
          source_file_path: source.sourceFilePath,
          source_file_name: source.sourceFileName,
          source_url: sourceUrl,
          source_language: "zh",
          article_format: "markdown",
          section_type: "proverbs_chapter_note",
          unit_type: "chapter",
          bible_book: "Proverbs",
          passage_reference: topic,
          passage_start_chapter: chapter,
          passage_end_chapter: chapter,
          chapter,
          chunk_part_index: 0,
          chunk_part_count: 1,
          paragraph_count: contentParagraphs.length,
          word_count: countWords(chunkText)
        }
      };
    })
  };
}

type NoteParagraph = {
  text: string;
  isStyledVerse: boolean;
  isExplicitQuote: boolean;
  headingLevel: number | null;
};

/**
 * The Proverbs notes are kept as Markdown so they can be edited by hand. Each non-empty
 * Markdown line is one note paragraph, mirroring one `<p>` of the original Google Doc export,
 * and `**bold**` spans stand in for the doc's bold runs used to mark quoted verses.
 *
 * Three pieces of Markdown are honored as explicit authored formatting, taking priority over
 * the heuristics below that infer formatting from plain text:
 * - A `#`-`######` heading is kept as content and re-emitted at the same level, except when it
 *   is itself a chapter marker (e.g. `# 箴言第五章`, consumed as the chapter boundary) or an
 *   outline-only heading - the `## Proverbs 10` chapter separators and the linked Bible-citation
 *   headings remain excluded, as they were when this parser read the Google Docs HTML export.
 * - A `>` line is kept as an explicit verse quote.
 * - A `-` bullet is treated the same as the historical `*` explanation marker: the marker is
 *   stripped and the line flows as a plain explanatory paragraph, not a rendered list.
 */
function extractParagraphs(markdown: string): NoteParagraph[] {
  return markdown
    .split(/\r?\n/)
    .map((line) => toMarkdownLine(line))
    .filter((line): line is MarkdownLine => line !== null)
    .map(({ raw, isExplicitQuote, headingLevel }) => {
      const text = markdownToText(raw);
      const totalLength = text.replace(/\s/g, "").length;
      const boldLength = [...raw.matchAll(/(?<!\\)\*\*([\s\S]*?)(?<!\\)\*\*/g)].reduce(
        (length, match) => length + markdownToText(match[1]).replace(/\s/g, "").length,
        0
      );

      return {
        text,
        isExplicitQuote,
        headingLevel,
        isStyledVerse:
          totalLength > 0 &&
          boldLength / totalLength >= 0.55 &&
          (startsWithVerseNumber(text) || startsWithCompactVerseNumber(text))
      };
    })
    .filter((paragraph) => paragraph.text.length > 0);
}

type MarkdownLine = { raw: string; isExplicitQuote: boolean; headingLevel: number | null };

function toMarkdownLine(line: string): MarkdownLine | null {
  const headingMatch = /^\s{0,3}(#{1,6})\s+(.*)$/.exec(line);

  if (headingMatch) {
    const level = headingMatch[1].length;
    const headingText = headingMatch[2];
    const plainHeadingText = markdownToText(headingText);

    if (parseChapterHeading(plainHeadingText) !== null) {
      return { raw: headingText, isExplicitQuote: false, headingLevel: null };
    }

    if (isOutlineHeading(headingText, plainHeadingText)) {
      return null;
    }

    return { raw: headingText, isExplicitQuote: false, headingLevel: level };
  }

  const quoteMatch = /^\s{0,3}>\s?(.*)$/.exec(line);

  if (quoteMatch) {
    return { raw: quoteMatch[1], isExplicitQuote: true, headingLevel: null };
  }

  return { raw: line, isExplicitQuote: false, headingLevel: null };
}

/** Document-outline headings (chapter separators, linked Bible citations) are never note content. */
function isOutlineHeading(rawHeadingText: string, plainHeadingText: string) {
  return (
    /^Proverbs\s+\d+$/i.test(plainHeadingText) ||
    plainHeadingText === "箴言" ||
    /(?<!\\)\[[^\]]*\]\([^)]*\)/.test(rawHeadingText)
  );
}

function formatNoteParagraphs(paragraphs: NoteParagraph[]) {
  // Once a chapter uses any explicit `>`/`#` Markdown, trust the author's formatting completely
  // instead of guessing quotes and headings from plain text - a hand-written line that merely
  // starts with a quote mark or a verse-like number should stay plain unless it is marked `>`.
  const usesExplicitMarkup = paragraphs.some((paragraph) => paragraph.isExplicitQuote || paragraph.headingLevel !== null);
  const blocks: string[] = [];
  let activeVerseText = "";
  let activeVerseEnd: number | null = null;

  paragraphs.forEach((paragraph, index) => {
      const nextParagraph = paragraphs[index + 1]?.text ?? "";
      const text = removeLeadingExplanationMarker(paragraph.text);

      if (paragraph.headingLevel !== null) {
        blocks.push(`${"#".repeat(paragraph.headingLevel)} ${text}`);
        return;
      }

      if (paragraph.isExplicitQuote) {
        blocks.push(`> ${text}`);
        activeVerseText = text;
        activeVerseEnd = parseVerseEnd(text);
        return;
      }

      if (usesExplicitMarkup) {
        blocks.push(text);
        return;
      }

      const sectionHeading = parseSectionHeading(text);

      if (sectionHeading) {
        blocks.push(`## ${sectionHeading}`);
        return;
      }

      const referencedVerseAndExplanation = splitReferencedVerseAndExplanation(text, activeVerseText);

      if (referencedVerseAndExplanation) {
        blocks.push(`> ${referencedVerseAndExplanation.quote}`);
        const trailingVerse = splitTrailingSequentialVerse(referencedVerseAndExplanation.explanation, activeVerseEnd);

        if (trailingVerse) {
          blocks.push(trailingVerse.explanation, `> ${trailingVerse.verse}`);
          activeVerseText = trailingVerse.verse;
          activeVerseEnd = parseVerseEnd(trailingVerse.verse);
        } else {
          blocks.push(referencedVerseAndExplanation.explanation);
        }
        return;
      }

      const verseAndExplanation = splitVerseAndExplanation(text);

      if (verseAndExplanation) {
        blocks.push(`> ${verseAndExplanation.quote}`, verseAndExplanation.explanation);
        activeVerseText = "";
        activeVerseEnd = null;
        return;
      }

      const isVerse =
        paragraph.isStyledVerse ||
        startsWithExplicitVerseQuote(text) ||
        startsWithEnglishBibleReference(text) ||
        startsWithCompactChineseVerse(text) ||
        (startsWithVerseNumber(text) && startsWithExplanationMarker(nextParagraph));

      blocks.push(isVerse ? `> ${text}` : text);

      if (isVerse) {
        if (startsWithVerseNumber(text) || startsWithCompactChineseVerse(text)) {
          activeVerseText = text;
          activeVerseEnd = parseVerseEnd(text);
        } else {
          activeVerseText = "";
          activeVerseEnd = null;
        }
      }
    });

  return blocks
    .join("\n\n")
    .trim();
}

function splitReferencedVerseAndExplanation(text: string, activeVerseText: string) {
  if (!activeVerseText) {
    return null;
  }

  const match = /^(.+?)([:：])\s*(.+)$/.exec(text);

  if (!match) {
    return null;
  }

  const quote = match[1].trim();
  const comparableQuote = normalizeVerseComparisonText(quote);
  const comparableVerse = normalizeVerseComparisonText(activeVerseText);

  if (
    comparableQuote.length === 0 ||
    !comparableVerse.includes(comparableQuote) ||
    startsWithExplanatoryPhrase(quote)
  ) {
    return null;
  }

  return {
    quote: `${quote}${match[2]}`,
    explanation: removeLeadingExplanationMarker(match[3].trim())
  };
}

function splitTrailingSequentialVerse(text: string, activeVerseEnd: number | null) {
  if (activeVerseEnd === null) {
    return null;
  }

  const nextVerse = activeVerseEnd + 1;
  const match = new RegExp(`^(.+?)[,，。.;；]\\s*(${nextVerse}\\s*[:：].+)$`).exec(text);

  if (!match) {
    return null;
  }

  return {
    explanation: match[1].trim(),
    verse: match[2].trim()
  };
}

function parseVerseEnd(text: string) {
  const match = /^(\d+)(?:\s*[-–]\s*(\d+))?\s*(?:[:：.]|\s|[「『“])/.exec(text);

  if (match) {
    return Number(match[2] ?? match[1]);
  }

  const compactMatch = /^([1-9]|[12]\d|3[01])(?=[\p{Script=Han}])/u.exec(text);
  return compactMatch ? Number(compactMatch[1]) : null;
}

function normalizeVerseComparisonText(text: string) {
  return text.replace(/[\s，,。；;：:！？?!「」『』“”]/g, "");
}

function startsWithExplanatoryPhrase(text: string) {
  return /^(?:这|這)种|^(?:意思|表示|表明|比喻|所以|因为|因為|就是)/.test(text);
}

function parseSectionHeading(text: string) {
  const match = /^(【\s*\d+\s*[-–]\s*\d+\s*】)\s*(.+?)\s*[.]?$/.exec(text);

  if (!match) {
    return null;
  }

  const title = match[2].trim();

  if (title.length > 36 || /[，,；;：:！？?!。]/.test(title)) {
    return null;
  }

  return `${match[1]}${title}`;
}

function splitVerseAndExplanation(text: string) {
  const startsWithNumber = startsWithVerseNumber(text);
  const delimiters = [...text.matchAll(/--+|—|–|-(?!\d)/g)];

  for (const delimiter of delimiters) {
    const delimiterIndex = delimiter.index ?? -1;

    if (delimiterIndex <= 0) {
      continue;
    }

    const quote = text.slice(0, delimiterIndex).trim();
    const explanation = removeLeadingExplanationMarker(text.slice(delimiterIndex + delimiter[0].length).trim());
    const isShortVerseFragment =
      quote.length <= 45 && !/[。！？?!；;]/.test(quote) && !startsWithExplanatoryPhrase(quote);

    if (!explanation || (!startsWithNumber && !isShortVerseFragment)) {
      continue;
    }

    return {
      quote: `${quote}-`,
      explanation
    };
  }

  return null;
}

function formatTranslationMarkdown(text: string) {
  return text
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      if (/^(?:#{1,6}\s|>\s|[-+*]\s|\d+\.\s|```|~~~|---+$|___+$|\*\*\*+$|\*\*|__)/m.test(block)) {
        return block;
      }

      const normalizedBlock = /^\*[^*]/.test(block) && !/\*\s*$/.test(block) ? block.replace(/^\*\s*/, "") : block;
      const isVerse =
        startsWithVerseNumber(normalizedBlock) ||
        startsWithExplicitVerseQuote(normalizedBlock) ||
        startsWithEnglishBibleReference(normalizedBlock);

      return isVerse ? `> ${normalizedBlock}` : normalizedBlock;
    })
    .join("\n\n")
    .trim();
}

function startsWithVerseNumber(text: string) {
  return /^(?:【\s*\d+(?:\s*[-–]\s*\d+)?\s*】|(?:[一二三四五六七八九十廿卅]{0,3})?\d+(?:\s*[-–]\s*\d+)?\s*(?:[:：.]|\s|[「『“]))/u.test(
    text
  );
}

function startsWithCompactVerseNumber(text: string) {
  return /^(?:[1-9]|[12]\d|3[01])(?=[\p{Script=Han}])/u.test(text);
}

function startsWithCompactChineseVerse(text: string) {
  return startsWithCompactVerseNumber(text) && !/^\d{1,2}节(?:说|談|谈)/u.test(text) && /[，；：。！？]/u.test(text);
}

function startsWithExplicitVerseQuote(text: string) {
  return /^(?:【\s*\d+(?:\s*[-–]\s*\d+)?\s*】|\d+(?:\s*[-–]\s*\d+)?)?\s*[「『“"]/.test(text);
}

function startsWithEnglishBibleReference(text: string) {
  const match = /^((?:[1-3]\s*)?[A-Za-z]+(?:\s+(?:of\s+)?[A-Za-z]+){0,2}?)\s*\d+:\d+\b/.exec(text);

  if (!match) {
    return false;
  }

  const book = match[1].trim();
  return normalizeBibleBookName(book) !== null || normalizeBibleBookName(`${book}s`) !== null;
}

function startsWithExplanationMarker(text: string) {
  return /^\s*(?:\*+\s*|-\s+|\d+\.\s+)/.test(text);
}

/**
 * A leading `*` is the legacy explanation marker; a leading `-` or `1.` is its Markdown bullet
 * or numbered-list equivalent. All three flow as plain explanatory prose rather than a rendered
 * list, matching how the rest of the notes present these asides.
 */
function removeLeadingExplanationMarker(text: string) {
  return text.replace(/^\s*(?:\*+\s*|-\s+|\d+\.\s+)/, "");
}

function parseChapterHeading(paragraph: NoteParagraph | string) {
  const text = typeof paragraph === "string" ? paragraph : paragraph.text;
  const match = /^箴言第\s*([0-9０-９]+|[〇零一二三四五六七八九十百兩两]+)\s*章$/.exec(text);

  if (!match) {
    return null;
  }

  const numeral = match[1].replace(/[０-９]/g, (digit) => String(digit.charCodeAt(0) - 0xff10));

  if (/^\d+$/.test(numeral)) {
    return Number(numeral);
  }

  return parseChineseNumeral(numeral);
}

function parseChineseNumeral(value: string) {
  const digits: Record<string, number> = {
    "〇": 0,
    "零": 0,
    "一": 1,
    "二": 2,
    "兩": 2,
    "两": 2,
    "三": 3,
    "四": 4,
    "五": 5,
    "六": 6,
    "七": 7,
    "八": 8,
    "九": 9
  };
  const hundredIndex = value.indexOf("百");
  const hundred = hundredIndex >= 0 ? (digits[value[hundredIndex - 1]] ?? 1) * 100 : 0;
  const rest = hundredIndex >= 0 ? value.slice(hundredIndex + 1) : value;
  const tenIndex = rest.indexOf("十");

  if (tenIndex >= 0) {
    return hundred + (tenIndex === 0 ? 1 : (digits[rest[tenIndex - 1]] ?? 0)) * 10 + (digits[rest[tenIndex + 1]] ?? 0);
  }

  return hundred + [...rest].reduce((number, digit) => number * 10 + (digits[digit] ?? 0), 0);
}

function markdownToText(markdown: string) {
  return decodeHtmlEntities(
    markdown
      .replace(/(?<!\\)!?\[((?:[^\\\]]|\\.)*)\]\([^)]*\)/g, "$1")
      .replace(/(?<!\\)\*/g, "")
      .replace(/\\([\\`*_{}\[\]()#+\-.!&<>~|"'$=:;,/?@^%])/g, "$1")
  )
    .replace(/[\t \u00a0\u3000]+/g, " ")
    .replace(/ *\n */g, "\n")
    .trim();
}

function decodeHtmlEntities(text: string) {
  return text
    .replace(/&#(\d+);/g, (_match, value: string) => String.fromCodePoint(Number(value)))
    .replace(/&#x([0-9a-f]+);/gi, (_match, value: string) => String.fromCodePoint(Number.parseInt(value, 16)))
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&rsquo;/gi, "'")
    .replace(/&lsquo;/gi, "'")
    .replace(/&rdquo;/gi, '"')
    .replace(/&ldquo;/gi, '"')
    .replace(/&ndash;/gi, "–")
    .replace(/&mdash;/gi, "—")
    .replace(/&hellip;/gi, "...")
    .replace(/&egrave;/gi, "è");
}

function createExcerpt(text: string) {
  const normalized = text.replace(/\s+/g, " ").trim();
  return normalized.length <= 240 ? normalized : `${normalized.slice(0, 237).trimEnd()}...`;
}

function countWords(text: string) {
  const latinWordCount = text.match(/[A-Za-z0-9]+(?:['-][A-Za-z0-9]+)*/g)?.length ?? 0;
  const cjkCharacterCount = text.match(/[\u3400-\u9fff]/g)?.length ?? 0;
  return latinWordCount + cjkCharacterCount;
}
