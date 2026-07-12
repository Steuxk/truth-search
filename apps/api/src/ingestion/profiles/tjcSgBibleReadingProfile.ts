import path from "node:path";
import { normalizeBibleBookName } from "@truth-search/shared";

export const TJC_SG_BIBLE_READING_PROFILE = "tjc_sg_bible_reading" as const;
export const TJC_SG_BIBLE_READING_SOURCE_LINE = "Bible reading, tjc.sg";

export const TJC_SG_BIBLE_READING_SOURCE_METADATA = {
  source_type: "church_website",
  source_name: "tjc.sg - Bible Reading",
  source_label: TJC_SG_BIBLE_READING_SOURCE_LINE,
  source_line: TJC_SG_BIBLE_READING_SOURCE_LINE
} as const;

export type TjcSgBibleReadingSource = {
  rawHtml: string;
  sourceFilePath: string;
  sourceFileName: string;
  sourceUrl: string | null;
  aiTranslationText?: string | null;
};

export type TjcSgBibleReadingArticle = {
  profile: typeof TJC_SG_BIBLE_READING_PROFILE;
  title: string;
  documentType: "bible_reading_article";
  date: string | null;
  sourceFileName: string;
  sourceFilePath: string;
  sourceUrl: string | null;
  chunks: Array<{
    chunkIndex: number;
    chunkText: string;
    heading: string | null;
    topic: string | null;
    excerpt: string;
    aiTranslationHeading: string | null;
    aiTranslationText: string | null;
    aiTranslationLanguage: string | null;
    metadata: Record<string, unknown>;
  }>;
};

export function parseTjcSgBibleReadingProfile(source: TjcSgBibleReadingSource): TjcSgBibleReadingArticle {
  const title = extractTitle(source.rawHtml) ?? titleFromFileName(source.sourceFileName);
  const date = extractIsoDate(source.rawHtml);
  const articleText = extractArticleText(source.rawHtml, title);
  const bibleReference = inferBibleReadingReference(title, source.sourceUrl);
  const excerpt = extractDescription(source.rawHtml) ?? createExcerpt(articleText);
  const hasChineseText = containsChineseText(articleText);
  const aiTranslation = parseAiTranslationMarkdown(source.aiTranslationText);

  return {
    profile: TJC_SG_BIBLE_READING_PROFILE,
    title,
    documentType: "bible_reading_article",
    date,
    sourceFileName: source.sourceFileName,
    sourceFilePath: source.sourceFilePath,
    sourceUrl: source.sourceUrl,
    chunks: [
      {
        chunkIndex: 0,
        chunkText: articleText,
        heading: title,
        topic: bibleReference?.label ?? "Bible Reading",
        excerpt,
        aiTranslationHeading: aiTranslation?.heading ?? null,
        aiTranslationText: aiTranslation?.text ?? null,
        aiTranslationLanguage: aiTranslation ? "en" : null,
        metadata: {
          profile: TJC_SG_BIBLE_READING_PROFILE,
          ...TJC_SG_BIBLE_READING_SOURCE_METADATA,
          source_file_path: source.sourceFilePath,
          source_file_name: source.sourceFileName,
          source_url: source.sourceUrl,
          article_title: title,
          article_format: "html",
          section_type: "bible_reading_article",
          unit_type: "bible_reading_article",
          ...(hasChineseText ? { source_language: "zh" } : {}),
          ...(date ? { article_date: date } : {}),
          ...(bibleReference
            ? {
                bible_book: bibleReference.bibleBook,
                passage_reference: bibleReference.label,
                passage_start_chapter: bibleReference.startChapter,
                passage_end_chapter: bibleReference.endChapter
              }
            : {}),
          chunk_part_index: 0,
          chunk_part_count: 1,
          word_count: countWords(articleText),
          paragraph_count: articleText.split(/\n\s*\n/g).filter((paragraph) => paragraph.trim().length > 0).length
        }
      }
    ]
  };
}

export function parseAiTranslationMarkdown(text: string | null | undefined) {
  const trimmedText = text?.trim();

  if (!trimmedText) {
    return null;
  }

  const [firstLine = "", ...remainingLines] = trimmedText.split(/\n/);
  const heading = parseMarkdownHeadingLine(firstLine);

  if (!heading) {
    return {
      heading: null,
      text: trimmedText
    };
  }

  return {
    heading,
    text: remainingLines.join("\n").trim() || null
  };
}

function parseMarkdownHeadingLine(line: string) {
  const headingMatch = /^\s*(?:\*\*)?\s*#{1,6}\s+(.+?)\s*(?:\*\*)?\s*$/.exec(line);

  if (!headingMatch) {
    return null;
  }

  return stripWrappingMarkdownBold(headingMatch[1]).trim() || null;
}

function stripWrappingMarkdownBold(text: string) {
  return text.replace(/^\*\*(.+?)\*\*$/s, "$1");
}

function extractArticleText(html: string, title: string) {
  const mainHtml = extractMainHtml(html) ?? html;
  const contentHtml = removePageChrome(mainHtml);
  const markdown = htmlToMarkdown(contentHtml);
  const description = extractDescription(html) ?? extractIntroDescriptionFromMarkdown(markdown, title);
  let normalizedMarkdown = markdown
    .replace(/^#\s+(.+)$/m, "")
    .replace(/^\s*Bible Reading\s*$/gim, "")
    .replace(createStandaloneLinePattern(description), "")
    .replace(/(?:^|\n)Contents\s*\n+(?:(?:-\s+[^\n]+)\s*\n+)+(?=#{1,6}\s+)/i, "\n")
    .replace(/^\s*Contents\s*$/gim, "")
    .replace(/^\s*By\s+.+?\s+·\s+\d{1,2}\s+[A-Z][a-z]{2}\s+\d{4}\s+·\s+\d+\s+min read\s*$/gim, "")
    .replace(/^\s*Loading audio[.…]*\s*$/gim, "")
    .replace(/^\s*0\.75×\s+1×\s+1\.25×\s+1\.5×\s*$/gim, "")
    .replace(/^\s*Written by\s*$/gim, "")
    .replace(/^\s*A little robe\s*$/gim, "")
    .replace(/^\s*\d+\s+min read\s*$/gim, "")
    .replace(/^\s*\d{1,2}\s+[A-Z][a-z]{2}\s+\d{4}\s*$/gm, "")
    .replace(/^Related Topics[\s\S]*$/im, "")
    .replace(/^←\s*Back to Publications[\s\S]*$/im, "")
    .replace(/^Keep reading[\s\S]*$/im, "")
    .replace(/^##\s+More from our brethren[\s\S]*$/im, "")
    .replace(/^##\s+Founded by the Holy Spirit[\s\S]*$/im, "")
    .replace(/^#\s+Who We Are[\s\S]*$/im, "")
    .replace(/^##\s+Follow us on social media[\s\S]*$/im, "")
    .replace(/^#\s+(.+)$/gm, "### $1")
    .replace(/^##\s+(.+)$/gm, "### $1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  normalizedMarkdown = removeLeadingAnchorLists(normalizedMarkdown);

  if (description) {
    return [`# ${description}`, normalizedMarkdown].filter(Boolean).join("\n\n");
  }

  return normalizedMarkdown || `# ${title}`;
}

function extractMainHtml(html: string) {
  return html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1]?.trim() ?? null;
}

function removePageChrome(html: string) {
  return html
    .replace(/<nav\b[\s\S]*?<\/nav>/gi, "")
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style>/gi, "")
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, "");
}

function htmlToMarkdown(html: string) {
  return html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi, (_match, inner: string) => `\n\n# ${htmlToText(inner)}\n\n`)
    .replace(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi, (_match, inner: string) => `\n\n## ${htmlToText(inner)}\n\n`)
    .replace(/<h3\b[^>]*>([\s\S]*?)<\/h3>/gi, (_match, inner: string) => `\n\n### ${htmlToText(inner)}\n\n`)
    .replace(/<blockquote\b[^>]*>([\s\S]*?)<\/blockquote>/gi, (_match, inner: string) => `\n\n> ${htmlToText(inner)}\n\n`)
    .replace(/<p\b[^>]*>([\s\S]*?)<\/p>/gi, (_match, inner: string) => `\n\n${htmlToText(inner)}\n\n`)
    .replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (_match, inner: string) => `\n\n- ${htmlToText(inner)}\n\n`)
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function extractTitle(html: string) {
  const heading = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
  if (heading) {
    return htmlToText(heading).slice(0, 240);
  }

  const title = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  return title ? htmlToText(title).replace(/\s*\|\s*True Jesus Church Singapore\s*$/i, "").slice(0, 240) : null;
}

function extractDescription(html: string) {
  const description =
    html.match(/<meta\b[^>]*name=["']description["'][^>]*content=["']([^"']+)["'][^>]*>/i)?.[1] ??
    html.match(/<meta\b[^>]*content=["']([^"']+)["'][^>]*name=["']description["'][^>]*>/i)?.[1];

  const text = description ? htmlToText(description) : null;
  return text && !/^null$/i.test(text) ? text : null;
}

function extractIntroDescriptionFromMarkdown(markdown: string, title: string) {
  const blocks = markdown.split(/\n{2,}/).map((block) => block.trim()).filter(Boolean);
  const titleIndex = blocks.findIndex((block) => block === `# ${title}`);
  const candidate = titleIndex >= 0 ? blocks[titleIndex + 1] : null;

  if (!candidate || candidate.startsWith("#") || isPageChromeLine(candidate)) {
    return null;
  }

  return candidate;
}

function isPageChromeLine(text: string) {
  return /^(Bible Reading|Contents|Written by|A little robe|\d+\s+min read|\d{1,2}\s+[A-Z][a-z]{2}\s+\d{4}|By\s+.+?\s+·\s+\d{1,2}\s+[A-Z][a-z]{2}\s+\d{4}\s+·\s+\d+\s+min read)$/i.test(
    text
  );
}

function extractIsoDate(html: string) {
  const dateTime = html.match(/<time\b[^>]*dateTime=["']([^"']+)["'][^>]*>/i)?.[1];
  if (dateTime) {
    return dateTime.slice(0, 10);
  }

  const visibleDate = htmlToText(html).match(/\b(\d{1,2})\s+([A-Z][a-z]{2})\s+(\d{4})\b/);
  if (!visibleDate) {
    return null;
  }

  const month = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].indexOf(
    visibleDate[2]
  );

  return month >= 0
    ? `${visibleDate[3]}-${String(month + 1).padStart(2, "0")}-${String(visibleDate[1]).padStart(2, "0")}`
    : null;
}

function inferBibleReadingReference(title: string, sourceUrl: string | null) {
  const candidates = [title, sourceUrl ? sourceUrl.split("/").at(-1)?.replace(/-/g, " ") ?? "" : ""];

  for (const candidate of candidates) {
    const match = candidate.match(
      /\b((?:[1-3]\s+)?[A-Za-z]+(?:\s+of\s+[A-Za-z]+)?)\s+(?:chapters?\s+)?(\d+)(?:\s*[-–]\s*(\d+))?\b/i
    );
    const bibleBook = match ? normalizeBibleBookName(match[1]) : null;

    if (bibleBook) {
      const startChapter = Number(match?.[2]);
      const endChapter = match?.[3] ? Number(match[3]) : startChapter;
      return {
        bibleBook,
        startChapter,
        endChapter,
        label: startChapter === endChapter ? `${bibleBook} ${startChapter}` : `${bibleBook} ${startChapter}-${endChapter}`
      };
    }
  }

  return null;
}

function htmlToText(html: string) {
  return decodeHtmlEntities(
    html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  );
}

function createExcerpt(text: string) {
  return text
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .slice(0, 45)
    .join(" ");
}

function createStandaloneLinePattern(text: string | null) {
  if (!text) {
    return /$a/;
  }

  return new RegExp(`^\\s*${escapeRegExp(text)}\\s*$`, "gim");
}

function removeLeadingAnchorLists(markdown: string) {
  return markdown.replace(/^(?:(?:-\s+[^\n]+)\s*\n+)+/, "").trim();
}

function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function countWords(text: string) {
  const latinWordCount = text.match(/[A-Za-z0-9]+(?:['-][A-Za-z0-9]+)*/g)?.length ?? 0;
  const cjkCharacterCount = text.match(/[\u3400-\u9fff]/g)?.length ?? 0;
  return latinWordCount + cjkCharacterCount;
}

function containsChineseText(text: string) {
  return /[\u3400-\u9fff]/.test(text);
}

function decodeHtmlEntities(text: string) {
  return text
    .replace(/&#(\d+);/g, (_match, value: string) => String.fromCodePoint(Number(value)))
    .replace(/&#x([0-9a-f]+);/gi, (_match, value: string) => String.fromCodePoint(Number.parseInt(value, 16)))
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&rsquo;/g, "'")
    .replace(/&lsquo;/g, "'")
    .replace(/&rdquo;/g, '"')
    .replace(/&ldquo;/g, '"')
    .replace(/&ndash;/g, "-")
    .replace(/&mdash;/g, "-");
}

function titleFromFileName(fileName: string) {
  return path
    .basename(fileName, path.extname(fileName))
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => `${part.slice(0, 1).toUpperCase()}${part.slice(1)}`)
    .join(" ");
}
