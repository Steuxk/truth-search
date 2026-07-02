import path from "node:path";

export const TJC_SG_BELIEF_PROFILE = "tjc_sg_belief" as const;

export const TJC_SG_BELIEF_SOURCE_METADATA = {
  source_type: "church_website",
  source_name: "tjc.sg - what we believe",
  source_priority: "official",
  source_label: "tjc.sg - what we believe"
} as const;

export type TjcSgBeliefSource = {
  rawHtml: string;
  sourceFilePath: string;
  sourceFileName: string;
  sourceUrl: string | null;
};

export type TjcSgBeliefChunk = {
  chunkIndex: number;
  chunkText: string;
  heading: string | null;
  topic: string | null;
  excerpt: string;
  metadata: Record<string, unknown>;
};

export type TjcSgBeliefArticle = {
  profile: typeof TJC_SG_BELIEF_PROFILE;
  title: string;
  documentType: "belief_article";
  sourceFileName: string;
  sourceFilePath: string;
  sourceUrl: string | null;
  chunks: TjcSgBeliefChunk[];
};

export function parseTjcSgBeliefProfile(source: TjcSgBeliefSource): TjcSgBeliefArticle {
  const title = extractTitle(source.rawHtml) ?? titleFromFileName(source.sourceFileName);
  const articleText = extractArticleText(source.rawHtml, title);
  const statementOfFaith = extractStatementOfFaith(articleText);

  return {
    profile: TJC_SG_BELIEF_PROFILE,
    title,
    documentType: "belief_article",
    sourceFileName: source.sourceFileName,
    sourceFilePath: source.sourceFilePath,
    sourceUrl: source.sourceUrl,
    chunks: [mapBeliefChunk({ articleText, statementOfFaith, source, title })]
  };
}

function extractArticleText(html: string, title: string) {
  const mainHtml = extractMainHtml(html) ?? html;
  const contentHtml = removePageChrome(mainHtml);
  const markdown = htmlToMarkdown(contentHtml);
  const normalizedMarkdown = markdown
    .replace(/^#\s+(.+)$/m, "")
    .replace(/^\s*Article\s+\d+\s*$/gim, "")
    .replace(/^\s*Statement of faith\s*$/gim, "## Statement of faith")
    .replace(/^\s*Study\s*$/gim, "")
    .replace(/^\s*On video\s*$/gim, "")
    .replace(/^##\s+Related publications[\s\S]*$/im, "")
    .replace(/^Related publications[\s\S]*$/im, "")
    .replace(/\n*Download as PDF[\s\S]*$/i, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return normalizedMarkdown || `# ${title}`;
}

function extractMainHtml(html: string) {
  return html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1]?.trim() ?? null;
}

function removePageChrome(html: string) {
  return html
    .replace(/<nav\b[\s\S]*?<\/nav>/gi, "")
    .replace(/<section\b[^>]*>(?:(?!<section\b)[\s\S])*?<iframe\b(?:(?!<section\b)[\s\S])*?<\/section>/gi, "")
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
    .replace(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/gi, (_match, inner: string) => `\n\n${htmlToText(inner)}\n\n`)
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

function htmlToText(html: string) {
  return decodeHtmlEntities(
    html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  ).replace(/“\s*"/g, "“");
}

function extractTitle(html: string) {
  const heading = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
  if (heading) {
    return htmlToText(heading).slice(0, 240);
  }

  const title = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  if (title) {
    return htmlToText(title).replace(/\s*\|\s*True Jesus Church Singapore\s*$/i, "").slice(0, 240);
  }

  return null;
}

function mapBeliefChunk({
  articleText,
  statementOfFaith,
  source,
  title
}: {
  articleText: string;
  statementOfFaith: string;
  source: TjcSgBeliefSource;
  title: string;
}): TjcSgBeliefChunk {
  const paragraphs = articleText.split(/\n\s*\n/g).filter((paragraph) => paragraph.trim().length > 0);

  return {
    chunkIndex: 0,
    chunkText: articleText,
    heading: title,
    topic: title,
    excerpt: stripMarkdownForExcerpt(statementOfFaith) || createExcerpt(articleText),
    metadata: {
      profile: TJC_SG_BELIEF_PROFILE,
      ...TJC_SG_BELIEF_SOURCE_METADATA,
      source_file_path: source.sourceFilePath,
      source_file_name: source.sourceFileName,
      source_url: source.sourceUrl,
      article_title: title,
      article_format: "html",
      section_type: "belief_article",
      unit_type: "belief_article",
      chunk_part_index: 0,
      chunk_part_count: 1,
      statement_of_faith: statementOfFaith,
      word_count: countWords(articleText),
      paragraph_count: paragraphs.length
    }
  };
}

function extractStatementOfFaith(articleText: string) {
  const match = articleText.match(/(?:^|\n)## Statement of faith\s+([\s\S]*?)(?=\n##\s+|$)/);
  return match?.[1]?.trim() ?? "";
}

function createExcerpt(text: string) {
  return stripMarkdownForExcerpt(text)
    .split(" ")
    .slice(0, 90)
    .join(" ");
}

function stripMarkdownForExcerpt(text: string) {
  return text
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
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
