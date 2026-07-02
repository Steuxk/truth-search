import path from "node:path";

export const TJC_SG_DOCTRINE_ARTICLE_PROFILE = "tjc_sg_doctrine_article" as const;
export const TJC_SG_DOCTRINE_ARTICLE_SOURCE_LINE = "Doctrine, tjc.sg";

export const TJC_SG_DOCTRINE_ARTICLE_SOURCE_METADATA = {
  source_type: "church_website",
  source_name: "tjc.sg - Doctrine",
  source_label: TJC_SG_DOCTRINE_ARTICLE_SOURCE_LINE,
  source_line: TJC_SG_DOCTRINE_ARTICLE_SOURCE_LINE
} as const;

export type TjcSgDoctrineArticleSource = {
  rawHtml: string;
  sourceFilePath: string;
  sourceFileName: string;
  sourceUrl: string | null;
};

export type TjcSgDoctrineArticle = {
  profile: typeof TJC_SG_DOCTRINE_ARTICLE_PROFILE;
  title: string;
  documentType: "doctrine_article";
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
    metadata: Record<string, unknown>;
  }>;
};

export function parseTjcSgDoctrineArticleProfile(source: TjcSgDoctrineArticleSource): TjcSgDoctrineArticle {
  const title = extractTitle(source.rawHtml) ?? titleFromFileName(source.sourceFileName);
  const date = extractIsoDate(source.rawHtml);
  const articleText = extractArticleText(source.rawHtml, title);
  const excerpt = extractDescription(source.rawHtml) ?? createExcerpt(articleText);

  return {
    profile: TJC_SG_DOCTRINE_ARTICLE_PROFILE,
    title,
    documentType: "doctrine_article",
    date,
    sourceFileName: source.sourceFileName,
    sourceFilePath: source.sourceFilePath,
    sourceUrl: source.sourceUrl,
    chunks: [
      {
        chunkIndex: 0,
        chunkText: articleText,
        heading: title,
        topic: "Doctrine",
        excerpt,
        metadata: {
          profile: TJC_SG_DOCTRINE_ARTICLE_PROFILE,
          ...TJC_SG_DOCTRINE_ARTICLE_SOURCE_METADATA,
          source_file_path: source.sourceFilePath,
          source_file_name: source.sourceFileName,
          source_url: source.sourceUrl,
          article_title: title,
          article_format: "html",
          section_type: "doctrine_article",
          unit_type: "doctrine_article",
          ...(date ? { article_date: date } : {}),
          chunk_part_index: 0,
          chunk_part_count: 1,
          word_count: countWords(articleText),
          paragraph_count: articleText.split(/\n\s*\n/g).filter((paragraph) => paragraph.trim().length > 0).length
        }
      }
    ]
  };
}

function extractArticleText(html: string, title: string) {
  const mainHtml = extractMainHtml(html) ?? html;
  const contentHtml = removePageChrome(mainHtml);
  const markdown = htmlToMarkdown(contentHtml);
  const description = extractDescription(html) ?? extractIntroDescriptionFromMarkdown(markdown, title);
  let normalizedMarkdown = markdown
    .replace(/^#\s+(.+)$/m, "")
    .replace(/^\s*Doctrine\s*$/gim, "")
    .replace(createStandaloneLinePattern(description), "")
    .replace(/(?:^|\n)Contents\s*\n+(?:(?:-\s+[^\n]+)\s*\n+)+(?=#{1,6}\s+)/i, "\n")
    .replace(/^\s*Contents\s*$/gim, "")
    .replace(/^\s*(?:By\s+)?.+?\s+·\s+\d{1,2}\s+[A-Z][a-z]{2,4}\s+\d{4}\s+·\s+\d+\s+min read\s*$/gim, "")
    .replace(/^\s*Loading audio[.…]*\s*$/gim, "")
    .replace(/^\s*0\.75×\s+1×\s+1\.25×\s+1\.5×\s*$/gim, "")
    .replace(/^\s*Written by\s*$/gim, "")
    .replace(/^\s*\d+\s+min read\s*$/gim, "")
    .replace(/^\s*\d{1,2}\s+[A-Z][a-z]{2,4}\s+\d{4}\s*$/gm, "")
    .replace(/^Related Topics[\s\S]*$/im, "")
    .replace(/^←\s*Back to Publications[\s\S]*$/im, "")
    .replace(/^Keep reading[\s\S]*$/im, "")
    .replace(/^##\s+More from our brethren[\s\S]*$/im, "")
    .replace(/^##\s+Founded by the Holy Spirit[\s\S]*$/im, "")
    .replace(/^#\s+Who We Are[\s\S]*$/im, "")
    .replace(/^##\s+Follow us on social media[\s\S]*$/im, "")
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

  return description ? htmlToText(description) : null;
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
  return /^(Doctrine|Contents|Written by|\d+\s+min read|\d{1,2}\s+[A-Z][a-z]{2}\s+\d{4})$/i.test(text);
}

function extractIsoDate(html: string) {
  const dateTime = html.match(/<time\b[^>]*dateTime=["']([^"']+)["'][^>]*>/i)?.[1];
  if (dateTime) {
    return dateTime.slice(0, 10);
  }

  const visibleDate = htmlToText(html).match(/\b(\d{1,2})\s+([A-Z][a-z]{2,4})\s+(\d{4})\b/);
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
  return text.trim().split(/\s+/).filter(Boolean).length;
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
