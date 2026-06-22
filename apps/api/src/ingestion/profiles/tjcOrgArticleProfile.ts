import path from "node:path";
import { chunkText, type TextChunk } from "../../import/chunkText.js";

export const TJC_ORG_ARTICLE_PROFILE = "tjc_org_article" as const;

export const TJC_ORG_SOURCE_METADATA = {
  source_type: "ia_official",
  source_name: "tjc.org",
  source_priority: "official"
} as const;

export type TjcOrgArticleSource = {
  rawText: string;
  sourceFilePath: string;
  sourceFileName: string;
  extension: ".md" | ".txt" | ".html" | ".htm";
};

export type TjcOrgArticleChunk = {
  chunkIndex: number;
  chunkText: string;
  heading: string | null;
  topic: string | null;
  excerpt: string;
  metadata: Record<string, unknown>;
};

export type TjcOrgArticle = {
  profile: typeof TJC_ORG_ARTICLE_PROFILE;
  title: string;
  documentType: "article";
  sourceFileName: string;
  sourceFilePath: string;
  chunks: TjcOrgArticleChunk[];
};

export function parseTjcOrgArticleProfile(source: TjcOrgArticleSource): TjcOrgArticle {
  const articleText = normalizeSourceText(source.rawText, source.extension);
  const chunks = chunkText(articleText);
  const title = inferArticleTitle(articleText, chunks, source);

  return {
    profile: TJC_ORG_ARTICLE_PROFILE,
    title,
    documentType: "article",
    sourceFileName: source.sourceFileName,
    sourceFilePath: source.sourceFilePath,
    chunks: chunks.map((chunk) => mapArticleChunk(chunk, source, title))
  };
}

function normalizeSourceText(rawText: string, extension: TjcOrgArticleSource["extension"]) {
  const normalizedText = rawText.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();

  if (extension === ".html" || extension === ".htm") {
    return htmlToPlainText(normalizedText);
  }

  return normalizedText;
}

function htmlToPlainText(html: string) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<\/(?:p|div|section|article|h[1-6]|li|blockquote)>/gi, "\n\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function inferArticleTitle(articleText: string, chunks: TextChunk[], source: TjcOrgArticleSource) {
  const markdownHeading = articleText.match(/^#{1,6}\s+(.+)$/m)?.[1]?.trim();

  if (markdownHeading) {
    return stripMarkdownInline(markdownHeading).slice(0, 240);
  }

  const firstChunkHeading = chunks.find((chunk) => chunk.heading)?.heading;

  if (firstChunkHeading) {
    return stripMarkdownInline(firstChunkHeading).slice(0, 240);
  }

  return titleFromFileName(source.sourceFileName);
}

function mapArticleChunk(chunk: TextChunk, source: TjcOrgArticleSource, title: string): TjcOrgArticleChunk {
  return {
    chunkIndex: chunk.chunkIndex,
    chunkText: chunk.text,
    heading: chunk.heading ?? title,
    topic: chunk.topic ?? title,
    excerpt: chunk.excerpt,
    metadata: {
      profile: TJC_ORG_ARTICLE_PROFILE,
      ...TJC_ORG_SOURCE_METADATA,
      source_file_path: source.sourceFilePath,
      source_file_name: source.sourceFileName,
      article_title: title,
      article_format: source.extension.slice(1),
      section_type: "article_section",
      chunk_part_index: chunk.chunkIndex,
      word_count: chunk.metadata.wordCount,
      paragraph_count: chunk.metadata.paragraphCount,
      ...(chunk.metadata.headingLevel ? { heading_level: chunk.metadata.headingLevel } : {})
    }
  };
}

function titleFromFileName(fileName: string) {
  return path
    .basename(fileName, path.extname(fileName))
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => `${part.slice(0, 1).toUpperCase()}${part.slice(1)}`)
    .join(" ");
}

function stripMarkdownInline(text: string) {
  return text
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
}
