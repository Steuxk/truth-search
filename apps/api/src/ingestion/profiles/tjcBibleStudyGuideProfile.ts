import path from "node:path";
import type { BibleBookIntroduction, BibleStudyGuideTopic, ParsedBibleReference } from "@truth-search/shared";
import { formatBiblePassageLabel, normalizeBibleBookName, parseBiblePassageRange } from "@truth-search/shared";

export const TJC_BIBLE_STUDY_GUIDE_PROFILE = "tjc_bible_study_guide" as const;

export const TJC_BIBLE_STUDY_GUIDE_SOURCE_METADATA = {
  source_type: "tjc_bible_study_guide",
  source_name: "TJC Bible Study Guide",
  source_priority: "official"
} as const;

type ContentType = "qa" | "fact";
type IntroductionField = Exclude<
  keyof BibleBookIntroduction,
  "bibleBook" | "sourceLabel" | "sourceFileName" | "sourceUrl"
>;

export type TjcBibleStudyGuideSource = {
  rawHtml: string;
  sourceFilePath: string;
  sourceFileName: string;
  sourceUrl?: string | null;
  guideTitle?: string | null;
  order?: number | null;
};

export type TjcBibleStudyGuideChunk = {
  chunkIndex: number;
  chunkText: string;
  heading: string | null;
  topic: string | null;
  excerpt: string;
  metadata: Record<string, unknown>;
};

export type TjcBibleStudyGuideDocument = {
  profile: typeof TJC_BIBLE_STUDY_GUIDE_PROFILE;
  title: string;
  documentType: "bible_study_guide";
  sourceFileName: string;
  sourceFilePath: string;
  sourceUrl: string | null;
  guideTitle: string | null;
  bibleBook: string | null;
  passageReference: string | null;
  sourceLabel: string;
  bookIntroduction: BibleBookIntroduction | null;
  lessonSetting: string | null;
  guideTopics: BibleStudyGuideTopic[];
  chunks: TjcBibleStudyGuideChunk[];
};

type ParsedUnit = {
  contentType: ContentType;
  sectionHeading: string | null;
  subsectionHeading: string | null;
  header: string;
  question: string | null;
  answer: string | null;
  content: string;
  orderIndex: number;
};

export function parseTjcBibleStudyGuideProfile(source: TjcBibleStudyGuideSource): TjcBibleStudyGuideDocument {
  const title = extractLessonTitle(source.rawHtml) ?? titleFromFileName(source.sourceFileName);
  const guideTitle = normalizeText(source.guideTitle ?? extractGuideTitle(source.rawHtml) ?? "");
  const bibleBook = fullBibleBookName(extractBibleBook(source.rawHtml) ?? guideTitle);
  const passageReference = extractBiblePassage(source.rawHtml, bibleBook);
  const sourceUrl = source.sourceUrl ?? extractSourceUrl(source.rawHtml);
  const sourceLabel = generateSourceLabel(passageReference);
  const bookIntroduction = extractBookIntroduction(source.rawHtml, {
    bibleBook,
    guideTitle,
    sourceFileName: source.sourceFileName,
    sourceUrl
  });
  const lessonSetting = extractLessonSetting(source.rawHtml);
  const guideTopics = extractBibleStudyGuideTopics(source.rawHtml, {
    bibleBook,
    sourceFileName: source.sourceFileName,
    sourceUrl
  });
  const metadataBase = {
    profile: TJC_BIBLE_STUDY_GUIDE_PROFILE,
    ...TJC_BIBLE_STUDY_GUIDE_SOURCE_METADATA,
    source_file_path: source.sourceFilePath,
    source_file_name: source.sourceFileName,
    source_url: sourceUrl,
    source_label: sourceLabel,
    guide_title: guideTitle || null,
    bible_book: bibleBook,
    passage_reference: passageReference,
    lesson_title: title,
    document_order: source.order ?? null
  };
  const units = [...extractFactUnits(source.rawHtml), ...extractQuestionAnswerUnits(source.rawHtml)].sort(
    (left, right) => left.orderIndex - right.orderIndex
  );
  const chunks = dedupeUnits(units)
    .filter((unit) => unit.content.trim().length > 0)
    .map((unit, chunkIndex): TjcBibleStudyGuideChunk => {
      const unitId = generateStableUnitId(source.sourceFilePath, unit, chunkIndex);
      const searchText = createSearchText({
        guideTitle,
        passageReference,
        sectionHeading: unit.sectionHeading,
        subsectionHeading: unit.subsectionHeading,
        question: unit.question,
        content: unit.answer ?? unit.content
      });

      return {
        chunkIndex,
        chunkText: unit.answer ?? unit.content,
        heading: unit.header,
        topic: unit.sectionHeading ?? unit.header,
        excerpt: createExcerpt(unit.answer ?? unit.content),
        metadata: {
          ...metadataBase,
          content_type: unit.contentType,
          unit_type: unit.contentType === "qa" ? "question_answer" : "fact",
          unit_id: unitId,
          stable_chunk_id: unitId,
          section_heading: unit.sectionHeading,
          subsection_heading: unit.subsectionHeading,
          header: unit.header,
          question: unit.question,
          answer: unit.answer,
          content: unit.content,
          order_index: unit.orderIndex,
          chunk_part_index: 0,
          chunk_part_count: 1,
          search_text: searchText,
          word_count: countWords(unit.answer ?? unit.content),
          paragraph_count: countParagraphs(unit.answer ?? unit.content)
        }
      };
    });

  return {
    profile: TJC_BIBLE_STUDY_GUIDE_PROFILE,
    title,
    documentType: "bible_study_guide",
    sourceFileName: source.sourceFileName,
    sourceFilePath: source.sourceFilePath,
    sourceUrl,
    guideTitle: guideTitle || null,
    bibleBook,
    passageReference,
    sourceLabel,
    bookIntroduction,
    lessonSetting,
    guideTopics,
    chunks
  };
}

export function isIgnoredBibleStudyGuideSectionHeading(heading: string) {
  const normalized = normalizeHeadingKey(heading);
  return normalized === "keywordsphrases" || normalized === "keyverse" || normalized === "setting";
}

export function generateSourceLabel(passageReference: string | null) {
  return passageReference ? `Bible study guide, ${passageReference}` : "Bible study guide";
}

export function normalizeBiblePassageReference(reference: string, bibleBook: string | null) {
  const normalizedReference = normalizeText(reference)
    .replace(/\bGen\./gi, "Gen")
    .replace(/\s*[-–]\s*/g, "–")
    .replace(/\s+/g, " ")
    .trim();

  if (!normalizedReference) {
    return null;
  }

  const book = fullBibleBookName(bibleBook ?? "");
  const withoutDuplicateBook = book
    ? normalizedReference.replace(new RegExp(`^${escapeRegExp(book)}\\s+${escapeRegExp(book)}\\s*`, "i"), `${book} `)
    : normalizedReference;

  if (!book) {
    return withoutDuplicateBook;
  }

  const fullBookPattern = new RegExp(`^${escapeRegExp(book)}(?:\\b|(?=\\d))\\s*`, "i");
  if (fullBookPattern.test(withoutDuplicateBook)) {
    return withoutDuplicateBook.replace(fullBookPattern, `${book} `).trim();
  }

  const shortBook = shortBibleBookName(book);
  const shortBookPattern = shortBook ? new RegExp(`^${escapeRegExp(shortBook)}(?:\\b|(?=\\d))\\s*`, "i") : null;
  if (shortBookPattern?.test(withoutDuplicateBook)) {
    return withoutDuplicateBook.replace(shortBookPattern, `${book} `).trim();
  }

  return `${book} ${withoutDuplicateBook}`;
}

export function mergeBibleBookIntroductions(introductions: BibleBookIntroduction[]) {
  const byBook = new Map<string, BibleBookIntroduction>();

  for (const introduction of introductions) {
    const existing = byBook.get(introduction.bibleBook);

    if (!existing) {
      byBook.set(introduction.bibleBook, introduction);
      continue;
    }

    byBook.set(introduction.bibleBook, mergeIntroduction(existing, introduction));
  }

  return [...byBook.values()].sort((left, right) => left.bibleBook.localeCompare(right.bibleBook));
}

export function getIntroductionCompleteness(introduction: BibleBookIntroduction) {
  return INTRODUCTION_FIELDS.filter((field) => hasText(introduction[field])).length;
}

export function mergeBibleStudyGuideTopics(topics: BibleStudyGuideTopic[]) {
  const byKey = new Map<string, BibleStudyGuideTopic>();

  for (const topic of topics) {
    const key = [
      topic.bibleBook,
      normalizeHeadingKey(topic.topicTitle),
      topic.passageStartChapter,
      topic.passageStartVerse ?? "",
      topic.passageEndChapter,
      topic.passageEndVerse ?? ""
    ].join(":");
    const existing = byKey.get(key);

    if (!existing) {
      byKey.set(key, topic);
      continue;
    }

    byKey.set(key, {
      ...existing,
      sourceUrl: existing.sourceUrl ?? topic.sourceUrl,
      sourceFileName: existing.sourceFileName ?? topic.sourceFileName,
      orderIndex: Math.min(existing.orderIndex, topic.orderIndex)
    });
  }

  return [...byKey.values()].sort((left, right) => left.orderIndex - right.orderIndex || left.topicTitle.localeCompare(right.topicTitle));
}

function extractFactUnits(html: string): ParsedUnit[] {
  const section = extractSectionHtml(html, "lesson-did-you-know");
  if (!section) {
    return [];
  }

  const sectionHeading = normalizeDisplayHeading(htmlToPlainText(extractFirstTag(section, "h3") ?? "Did You Know?"));
  if (isIgnoredBibleStudyGuideSectionHeading(sectionHeading)) {
    return [];
  }

  const units: ParsedUnit[] = [];
  const listItemPattern = /<li\b[^>]*>([\s\S]*?)<\/li>/gi;

  for (const match of section.matchAll(listItemPattern)) {
    const content = htmlToPlainText(match[1] ?? "");

    if (!isMeaningfulText(content)) {
      continue;
    }

    units.push({
      contentType: "fact",
      sectionHeading,
      subsectionHeading: null,
      header: sectionHeading,
      question: null,
      answer: null,
      content,
      orderIndex: match.index ?? 0
    });
  }

  return units;
}

function extractQuestionAnswerUnits(html: string): ParsedUnit[] {
  const contentHtml = extractContentHtml(html);
  const units: ParsedUnit[] = [];
  const questionPattern =
    /<p\b[^>]*class=["'][^"']*\blesson-question\b[^"']*["'][^>]*>([\s\S]*?)<\/p>[\s\S]*?<div\b[^>]*class=["'][^"']*\blesson-answer\b[^"']*\banswer\b[^"']*["'][^>]*>([\s\S]*?)<a\b[^>]*class=["'][^"']*\bhide-answer\b[^"']*["']/gi;

  for (const match of contentHtml.matchAll(questionPattern)) {
    const question = normalizeQuestion(htmlToPlainText(match[1] ?? ""));
    const answer = htmlToPlainText(match[2] ?? "");

    if (!question || !answer || isEmptyAnswerPlaceholder(answer)) {
      continue;
    }

    const orderIndex = match.index ?? 0;
    const sectionHeading = findNearestHeading(contentHtml, orderIndex, "h3");
    const subsectionHeading = findNearestHeading(contentHtml, orderIndex, "h4");
    const usableSectionHeading =
      sectionHeading && !isIgnoredBibleStudyGuideSectionHeading(sectionHeading) ? sectionHeading : null;

    units.push({
      contentType: "qa",
      sectionHeading: usableSectionHeading,
      subsectionHeading,
      header: question,
      question,
      answer,
      content: answer,
      orderIndex
    });
  }

  return units;
}

function extractContentHtml(html: string) {
  const entryContent = html.match(/<div\b[^>]*class=["'][^"']*\bentry-content\b[^"']*["'][^>]*>([\s\S]*?)<\/article>/i)?.[1];
  return entryContent ?? html;
}

function extractSectionHtml(html: string, sectionId: string) {
  const startPattern = new RegExp(`<div\\b[^>]*id=["']${escapeRegExp(sectionId)}["'][^>]*>`, "i");
  const startMatch = html.match(startPattern);

  if (!startMatch || startMatch.index === undefined) {
    return null;
  }

  const start = startMatch.index;
  const nextSection = html.slice(start + startMatch[0].length).search(/<div\b[^>]*class=["'][^"']*\bbsg-section\b/i);
  const end = nextSection === -1 ? html.length : start + startMatch[0].length + nextSection;
  return html.slice(start, end);
}

function findNearestHeading(html: string, beforeIndex: number, tagName: "h3" | "h4") {
  const headingPattern = new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}>`, "gi");
  let nearestHeading: string | null = null;

  for (const match of html.matchAll(headingPattern)) {
    if ((match.index ?? 0) > beforeIndex) {
      break;
    }

    const heading = normalizeDisplayHeading(htmlToPlainText(match[1] ?? ""));
    if (heading) {
      nearestHeading = heading;
    }
  }

  return nearestHeading;
}

function extractLessonTitle(html: string) {
  const titleHtml = html.match(/<h2\b[^>]*class=["'][^"']*\bcpt-title\b[^"']*["'][^>]*>([\s\S]*?)<\/h2>/i)?.[1];
  if (!titleHtml) {
    return null;
  }

  return normalizeText(
    htmlToPlainText(titleHtml)
      .replace(/^\d+\s+/, "")
      .replace(/\s+/g, " ")
  );
}

function extractGuideTitle(html: string) {
  const guideHtml =
    html.match(/<a\b[^>]*class=["'][^"']*\btoc-item\b[^"']*\btitle\b[^"']*["'][^>]*>[\s\S]*?<span\b[^>]*class=["'][^"']*\bitem-label\b[^"']*["'][^>]*>([\s\S]*?)<\/span>/i)?.[1] ??
    html.match(/<title>([\s\S]*?)<\/title>/i)?.[1];

  const guideTitle = guideHtml ? htmlToPlainText(guideHtml).replace(/\s+[–-]\s+\d+\s+[–-].*$/i, "") : "";
  return normalizeText(guideTitle);
}

function extractBibleBook(html: string) {
  const bookHtml = html.match(/<div\b[^>]*class=["'][^"']*\bbook\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1];
  return bookHtml ? htmlToPlainText(bookHtml) : null;
}

function extractBiblePassage(html: string, bibleBook: string | null) {
  const titleReference = html.match(/<div\b[^>]*class=["'][^"']*\bbook-verses-wrapper\b[^"']*["'][^>]*title=["']([^"']+)["']/i)?.[1];
  if (titleReference) {
    return normalizeBiblePassageReference(decodeHtmlEntities(titleReference), bibleBook);
  }

  const versesHtml = html.match(/<div\b[^>]*class=["'][^"']*\bverses\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1];
  if (versesHtml) {
    return normalizeBiblePassageReference(htmlToPlainText(versesHtml), bibleBook);
  }

  return null;
}

function extractBookIntroduction(
  html: string,
  source: {
    bibleBook: string | null;
    guideTitle: string | null;
    sourceFileName: string;
    sourceUrl: string | null;
  }
): BibleBookIntroduction | null {
  const bibleBook = normalizeBibleBookName(source.bibleBook ?? source.guideTitle ?? "");

  if (!bibleBook) {
    return null;
  }

  const sections = createEmptyIntroductionSections();
  const sectionBackedFields = new Set<IntroductionField>();
  let currentField: IntroductionField | null = null;
  let hasStartedIntroduction = false;

  for (const [sectionId, field] of INTRODUCTION_SECTION_IDS) {
    const sectionHtml = extractSectionHtml(html, sectionId);
    if (!sectionHtml) {
      continue;
    }

    pushIntroductionText(sections, field, stripFirstHeading(sectionHtml));
    sectionBackedFields.add(field);
  }

  for (const block of extractTextBlocks(extractContentHtml(html))) {
    if (block.label) {
      const field = getIntroductionField(block.label);

      if (field) {
        currentField = field;
        hasStartedIntroduction = true;
        if (!sectionBackedFields.has(currentField)) {
          pushIntroductionText(sections, currentField, block.content);
        }
        continue;
      }

      if (hasStartedIntroduction && block.isHeading) {
        currentField = null;
      }
    }

    if (currentField && block.text && !sectionBackedFields.has(currentField)) {
      pushIntroductionText(sections, currentField, block.text);
    }
  }

  const introduction: BibleBookIntroduction = {
    bibleBook,
    author: normalizeIntroductionSection(sections.author),
    recipients: normalizeIntroductionSection(sections.recipients),
    date: normalizeIntroductionSection(sections.date),
    purpose: normalizeIntroductionSection(sections.purpose),
    setting: normalizeIntroductionSection(sections.setting),
    uniqueCharacteristics: normalizeIntroductionSection(sections.uniqueCharacteristics),
    centralVerse: normalizeIntroductionSection(sections.centralVerse),
    survey: normalizeIntroductionSection(sections.survey),
    sourceLabel: `Bible study guide, ${bibleBook}`,
    sourceFileName: source.sourceFileName,
    sourceUrl: source.sourceUrl
  };

  return INTRODUCTION_FIELDS.some((field) => hasText(introduction[field])) ? introduction : null;
}

function extractBibleStudyGuideTopics(
  html: string,
  source: {
    bibleBook: string | null;
    sourceFileName: string;
    sourceUrl: string | null;
  }
) {
  const bibleBook = normalizeBibleBookName(source.bibleBook ?? "");

  if (!bibleBook) {
    return [];
  }

  const tocHtml = extractGuideTocHtml(html);

  if (!tocHtml) {
    return [];
  }

  const topics: BibleStudyGuideTopic[] = [];
  const listItemPattern = /<li\b[^>]*>([\s\S]*?)<\/li>/gi;

  for (const match of tocHtml.matchAll(listItemPattern)) {
    const itemHtml = match[1] ?? "";
    const passageText = htmlToPlainText(
      itemHtml.match(/<span\b[^>]*class=["'][^"']*\bbsg-lesson-verses\b[^"']*["'][^>]*>([\s\S]*?)<\/span>/i)?.[1] ?? ""
    ).replace(/^\(|\)$/g, "");

    if (!passageText) {
      continue;
    }

    const anchorMatch =
      itemHtml.match(/<a\b[^>]*class=["'][^"']*\btoc-item\b[^"']*["'][^>]*>([\s\S]*?)<\/a>/i) ??
      itemHtml.match(/<a\b[^>]*class=["'][^"']*\bno-link\b[^"']*["'][^>]*>([\s\S]*?)<\/a>/i);
    const anchorHtml = anchorMatch?.[0] ?? "";
    const topicTitle = htmlToPlainText(anchorMatch?.[1] ?? "");

    if (!topicTitle) {
      continue;
    }

    const href = anchorHtml.match(/\bhref=(["'])(.*?)\1/i)?.[2] ?? null;
    const sourceUrl = href ? normalizeBsgSourceUrl(decodeHtmlEntities(href)) : source.sourceUrl;
    const topicBibleBook = inferBibleBookFromBsgSourceUrl(sourceUrl) ?? bibleBook;
    const passage = parseBiblePassageRange(passageText, topicBibleBook);

    if (!passage) {
      continue;
    }

    const orderText = htmlToPlainText(
      itemHtml.match(/<span\b[^>]*class=["'][^"']*\btoc-chapter\b[^"']*["'][^>]*>([\s\S]*?)<\/span>/i)?.[1] ?? ""
    );
    const parsedOrder = Number(orderText);
    const orderIndex = Number.isInteger(parsedOrder) && parsedOrder > 0 ? parsedOrder : topics.length + 1;

    topics.push(
      createBibleStudyGuideTopic({ bibleBook: topicBibleBook, topicTitle, passage, sourceUrl, sourceFileName: source.sourceFileName, orderIndex })
    );
  }

  return mergeBibleStudyGuideTopics(topics);
}

function extractGuideTocHtml(html: string) {
  const startMatch = html.match(/<div\b[^>]*class=["'][^"']*\bbsg-guide-toc\b[^"']*["'][^>]*>/i);

  if (!startMatch || startMatch.index === undefined) {
    return null;
  }

  const start = startMatch.index;
  const nextNavigation = html.slice(start + startMatch[0].length).search(/<div\b[^>]*class=["'][^"']*\bbsg-nav\b/i);
  const end = nextNavigation === -1 ? html.length : start + startMatch[0].length + nextNavigation;
  return html.slice(start, end);
}

function extractLessonSetting(html: string) {
  const settingHtml = extractSectionHtml(html, "lesson-setting");
  return settingHtml ? stripFirstHeading(settingHtml) : null;
}

function createBibleStudyGuideTopic(fields: {
  bibleBook: string;
  topicTitle: string;
  passage: ParsedBibleReference;
  sourceUrl: string | null;
  sourceFileName: string | null;
  orderIndex: number;
}): BibleStudyGuideTopic {
  const passageLabel = formatBiblePassageLabel(fields.passage);

  return {
    id: slugify(`${fields.bibleBook}-${fields.topicTitle}-${passageLabel}`).slice(0, 160),
    bibleBook: fields.bibleBook,
    topicTitle: fields.topicTitle,
    passageStartChapter: fields.passage.startChapter,
    passageStartVerse: fields.passage.startVerse,
    passageEndChapter: fields.passage.endChapter,
    passageEndVerse: fields.passage.endVerse,
    passageLabel,
    sourceUrl: fields.sourceUrl,
    sourceFileName: fields.sourceFileName,
    sourceLabel: `Bible study guide, ${passageLabel}`,
    orderIndex: fields.orderIndex
  };
}

function normalizeBsgSourceUrl(href: string) {
  try {
    const url = new URL(href.trim(), "https://bsg.tjc.org");
    url.hash = "";

    if (url.host !== "bsg.tjc.org" || !/^\/tjc_bsg_(?:guide|lesson)\//.test(url.pathname)) {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
}

function inferBibleBookFromBsgSourceUrl(sourceUrl: string | null) {
  if (!sourceUrl) {
    return null;
  }

  try {
    const url = new URL(sourceUrl);
    const lessonSlug = url.pathname.match(/^\/tjc_bsg_lesson\/([^/]+)/)?.[1] ?? "";
    const bookSlug = lessonSlug.replace(/-\d+$/, "");
    return normalizeBibleBookName(bookSlug.replace(/-/g, " "));
  } catch {
    return null;
  }
}

function extractTextBlocks(html: string) {
  const blocks: Array<{ label: string | null; content: string; text: string; isHeading: boolean }> = [];
  const markedHtml = html
    .replace(/<(h[1-6]|p|li|div)\b[^>]*>/gi, "\n[[BLOCK:$1]]")
    .replace(/<\/(?:h[1-6]|p|li|div)>/gi, "[[END]]\n");
  const blockPattern = /\[\[BLOCK:(h[1-6]|p|li|div)\]\]([\s\S]*?)(?=\[\[BLOCK:|$)/gi;

  for (const match of markedHtml.matchAll(blockPattern)) {
    const tagName = (match[1] ?? "").toLowerCase();
    const innerHtml = (match[2] ?? "").replace(/\[\[END\]\]/g, "");
    const text = htmlToPlainText(innerHtml);

    if (!text) {
      continue;
    }

    const boldLabel = innerHtml.match(/^\s*<(?:strong|b)\b[^>]*>([\s\S]*?)<\/(?:strong|b)>\s*:?\s*([\s\S]*)$/i);

    if (boldLabel) {
      blocks.push({
        label: htmlToPlainText(boldLabel[1] ?? ""),
        content: htmlToPlainText(boldLabel[2] ?? ""),
        text,
        isHeading: false
      });
      continue;
    }

    const inlineLabel = text.match(/^([A-Za-z ]{3,40})\s*[:：]\s+([\s\S]+)$/);

    if (inlineLabel) {
      blocks.push({
        label: inlineLabel[1] ?? null,
        content: normalizeText(inlineLabel[2] ?? ""),
        text,
        isHeading: false
      });
      continue;
    }

    blocks.push({
      label: tagName.startsWith("h") ? text : null,
      content: "",
      text,
      isHeading: tagName.startsWith("h")
    });
  }

  return blocks;
}

function extractSourceUrl(html: string) {
  const canonical = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)?.[1];
  return canonical ? decodeHtmlEntities(canonical) : null;
}

function extractFirstTag(html: string, tagName: string) {
  return html.match(new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}>`, "i"))?.[1] ?? null;
}

function htmlToPlainText(html: string) {
  return normalizeText(
    decodeHtmlEntities(
      html
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
        .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
        .replace(/<sup\b[^>]*class=["'][^"']*\bbsg-ref\b[^"']*["'][^>]*>[\s\S]*?<\/sup>/gi, "")
        .replace(/<i\b[^>]*class=["'][^"']*\blesson-question-type\b[^"']*["'][^>]*>[\s\S]*?<\/i>/gi, "")
        .replace(/<a\b[^>]*class=["'][^"']*\b(?:show-answer|hide-answer)\b[^"']*["'][^>]*>[\s\S]*?<\/a>/gi, "")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/(?:p|div|li|h[1-6]|tr|table|ol|ul)>/gi, "\n")
        .replace(/<[^>]+>/g, "")
    )
  );
}

function decodeHtmlEntities(text: string) {
  return text
    .replace(/&#(\d+);/g, (_, codePoint: string) => String.fromCodePoint(Number(codePoint)))
    .replace(/&#x([0-9a-f]+);/gi, (_, codePoint: string) => String.fromCodePoint(Number.parseInt(codePoint, 16)))
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&ndash;/gi, "–")
    .replace(/&mdash;/gi, "—")
    .replace(/&hellip;/gi, "...")
    .replace(/&rsquo;/gi, "’")
    .replace(/&lsquo;/gi, "‘")
    .replace(/&rdquo;/gi, "”")
    .replace(/&ldquo;/gi, "“");
}

function normalizeText(text: string) {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]+([,.;:!?])/g, "$1")
    .trim();
}

function normalizeDisplayHeading(heading: string) {
  const normalized = normalizeText(heading).replace(/\.+\?*$/, "?");
  return normalizeHeadingKey(normalized) === "didyouknow" ? "Did You Know?" : normalized;
}

function normalizeHeadingKey(heading: string) {
  return heading.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

const INTRODUCTION_FIELDS: IntroductionField[] = [
  "author",
  "recipients",
  "date",
  "purpose",
  "setting",
  "uniqueCharacteristics",
  "centralVerse",
  "survey"
];

const INTRODUCTION_SECTION_IDS: Array<[string, IntroductionField]> = [
  ["author", "author"],
  ["recipient", "recipients"],
  ["recipients", "recipients"],
  ["date", "date"],
  ["purpose", "purpose"],
  ["setting", "setting"],
  ["unique_characteristics", "uniqueCharacteristics"],
  ["central_verse", "centralVerse"],
  ["survey", "survey"]
];

function createEmptyIntroductionSections() {
  return {
    author: [] as string[],
    recipients: [] as string[],
    date: [] as string[],
    purpose: [] as string[],
    setting: [] as string[],
    uniqueCharacteristics: [] as string[],
    centralVerse: [] as string[],
    survey: [] as string[]
  };
}

function getIntroductionField(heading: string): IntroductionField | null {
  const normalized = normalizeHeadingKey(heading);
  const map: Record<string, IntroductionField> = {
    author: "author",
    recipient: "recipients",
    recipients: "recipients",
    date: "date",
    purpose: "purpose",
    purposeoccasion: "purpose",
    setting: "setting",
    uniquecharacteristic: "uniqueCharacteristics",
    uniquecharacteristics: "uniqueCharacteristics",
    centralverse: "centralVerse",
    survey: "survey"
  };

  return map[normalized] ?? null;
}

function stripFirstHeading(html: string) {
  return htmlToPlainText(html.replace(/<h[1-6]\b[^>]*>[\s\S]*?<\/h[1-6]>/i, ""));
}

function pushIntroductionText(sections: ReturnType<typeof createEmptyIntroductionSections>, field: IntroductionField, text: string) {
  const cleaned = normalizeText(text);

  if (cleaned && !sections[field].includes(cleaned)) {
    sections[field].push(cleaned);
  }
}

function normalizeIntroductionSection(parts: string[]) {
  const text = normalizeText(parts.join("\n\n"));
  return text.length > 0 ? text : null;
}

function mergeIntroduction(left: BibleBookIntroduction, right: BibleBookIntroduction) {
  const leftCompleteness = getIntroductionCompleteness(left);
  const rightCompleteness = getIntroductionCompleteness(right);
  const base = rightCompleteness > leftCompleteness ? right : left;
  const fallback = base === left ? right : left;
  const merged: BibleBookIntroduction = { ...base };

  for (const field of INTRODUCTION_FIELDS) {
    if (!hasText(merged[field]) && hasText(fallback[field])) {
      merged[field] = fallback[field];
    }
  }

  return merged;
}

function hasText(value: string | null) {
  return Boolean(value && value.trim().length > 0);
}

function normalizeQuestion(question: string) {
  const withoutIcons = normalizeText(question).replace(/\s+/g, " ");
  const repaired = withoutIcons.replace(/:\s+([A-Z][a-z])/g, (_, firstWordStart: string) => `, ${firstWordStart.toLowerCase()}`);
  if (/^(how|what|why|when|where|who|whom|which|describe|contrast|explain|list|compare)\b/i.test(repaired)) {
    return `${repaired.replace(/[.?!]+$/, "")}?`;
  }

  return /[?.!]$/.test(repaired) ? repaired : `${repaired}?`;
}

function isMeaningfulText(text: string) {
  return countWords(text) >= 3;
}

function isEmptyAnswerPlaceholder(answer: string) {
  return normalizeHeadingKey(answer) === "theanswerisempty";
}

function dedupeUnits(units: ParsedUnit[]) {
  const seen = new Set<string>();
  const deduped: ParsedUnit[] = [];

  for (const unit of units) {
    const key = `${unit.contentType}:${unit.header}:${unit.content}`.toLowerCase();
    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    deduped.push(unit);
  }

  return deduped;
}

function generateStableUnitId(sourceFilePath: string, unit: ParsedUnit, fallbackIndex: number) {
  const base = `${path.basename(sourceFilePath, path.extname(sourceFilePath))}-${unit.contentType}-${unit.header}-${fallbackIndex}`;
  return slugify(base).slice(0, 160);
}

function createSearchText(fields: {
  guideTitle: string | null;
  passageReference: string | null;
  sectionHeading: string | null;
  subsectionHeading: string | null;
  question: string | null;
  content: string;
}) {
  return [
    fields.guideTitle,
    fields.passageReference,
    fields.sectionHeading,
    fields.subsectionHeading,
    fields.question,
    fields.content
  ]
    .filter((field): field is string => Boolean(field && field.trim()))
    .join("\n");
}

function createExcerpt(text: string) {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const excerpt = words.slice(0, 45).join(" ");
  return words.length > 45 ? `${excerpt}...` : excerpt;
}

function countWords(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function countParagraphs(text: string) {
  return text.split(/\n\s*\n/g).filter((paragraph) => paragraph.trim().length > 0).length;
}

function titleFromFileName(fileName: string) {
  return path
    .basename(fileName, path.extname(fileName))
    .replace(/^\d+[-_]+/, "")
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => `${part.slice(0, 1).toUpperCase()}${part.slice(1)}`)
    .join(" ");
}

function fullBibleBookName(book: string | null) {
  const normalized = normalizeText(book ?? "").replace(/\.$/, "");
  const abbreviationMap: Record<string, string> = {
    "1co": "1 Corinthians",
    "2co": "2 Corinthians",
    gal: "Galatians",
    gen: "Genesis",
    ex: "Exodus",
    exod: "Exodus",
    act: "Acts",
    rom: "Romans",
    mat: "Matthew",
    matt: "Matthew",
    mak: "Mark",
    jhn: "John",
    luk: "Luke",
    mt: "Matthew",
    rev: "Revelation"
  };
  return normalizeBibleBookName(normalized) ?? abbreviationMap[normalized.toLowerCase()] ?? (normalized || null);
}

function shortBibleBookName(book: string) {
  const map: Record<string, string> = {
    "1 Corinthians": "1Co",
    "2 Corinthians": "2Co",
    Galatians: "Gal",
    Genesis: "Gen",
    Exodus: "Exod",
    Acts: "Act",
    Romans: "Rom",
    Matthew: "Mat",
    Mark: "Mak",
    John: "Jhn",
    Luke: "Luk",
    Revelation: "Rev"
  };
  return map[book] ?? null;
}

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
