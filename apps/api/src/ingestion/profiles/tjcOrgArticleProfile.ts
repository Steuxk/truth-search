import path from "node:path";
import { chunkText, type TextChunk } from "../../import/chunkText.js";

export const TJC_ORG_ARTICLE_PROFILE = "tjc_org_article" as const;
export const TJC_ORG_BASIC_BELIEF_SOURCE_URL = "https://tjc.org/intro-to-basic-beliefs/";
export const TJC_ORG_BASIC_BELIEF_SOURCE_LINE = "Basic belief, IA site";

export const TJC_ORG_SOURCE_METADATA = {
  source_type: "ia_official",
  source_name: "IA site",
  source_priority: "official",
  source_label: TJC_ORG_BASIC_BELIEF_SOURCE_LINE,
  source_line: TJC_ORG_BASIC_BELIEF_SOURCE_LINE,
  source_url: TJC_ORG_BASIC_BELIEF_SOURCE_URL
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
  const questionAnswerChunks = parseQuestionAnswerChunks(articleText);
  const chunks = questionAnswerChunks.length > 0 ? [] : chunkText(articleText);
  const title = questionAnswerChunks.length > 0 ? "IA website materials" : inferArticleTitle(articleText, chunks, source);

  return {
    profile: TJC_ORG_ARTICLE_PROFILE,
    title,
    documentType: "article",
    sourceFileName: source.sourceFileName,
    sourceFilePath: source.sourceFilePath,
    chunks:
      questionAnswerChunks.length > 0
        ? questionAnswerChunks.map((chunk, index) => mapQuestionAnswerChunk(chunk, index, source, title))
        : chunks.map((chunk) => mapArticleChunk(chunk, source, title))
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

type QuestionAnswerBlock = {
  question: string;
  answer: string;
};

function parseQuestionAnswerChunks(articleText: string): QuestionAnswerBlock[] {
  if (!/q(?:uesti?on|uesion)\s+\d+\s*:/i.test(articleText)) {
    return [];
  }

  const blocks: QuestionAnswerBlock[] = [];
  const questionPattern = /^\s*(Q(?:uesti?on|uesion)\s+\d+\s*:\s*.+?)\s*$/gim;
  const matches = [...articleText.matchAll(questionPattern)];

  for (let index = 0; index < matches.length; index += 1) {
    const match = matches[index];
    const nextMatch = matches[index + 1];
    const question = normalizeQuestion(match[1] ?? "");
    const blockStart = (match.index ?? 0) + match[0].length;
    const blockEnd = nextMatch?.index ?? articleText.length;
    const blockText = articleText.slice(blockStart, blockEnd);
    const answer = extractAnswerText(blockText);

    if (!question || !answer) {
      continue;
    }

    blocks.push({
      question,
      answer
    });
  }

  if (blocks.length === 0) {
    return [];
  }

  return blocks.map((block) => ({
    question: block.question,
    answer: block.answer
  }));
}

function mapQuestionAnswerChunk(
  block: QuestionAnswerBlock,
  chunkIndex: number,
  source: TjcOrgArticleSource,
  title: string
): TjcOrgArticleChunk {
  return {
    chunkIndex,
    chunkText: block.answer,
    heading: block.question,
    topic: block.question,
    excerpt: createExcerpt(block.answer),
    metadata: {
      profile: TJC_ORG_ARTICLE_PROFILE,
      ...TJC_ORG_SOURCE_METADATA,
      source_file_path: source.sourceFilePath,
      source_file_name: source.sourceFileName,
      article_title: title,
      article_format: source.extension.slice(1),
      section_type: "resolution",
      unit_type: "question_answer",
      unit_id: buildUnitId(block.question, chunkIndex),
      question: block.question,
      chunk_part_index: 0,
      chunk_part_count: 1,
      word_count: countWords(block.answer),
      paragraph_count: block.answer.split(/\n\s*\n/g).filter((paragraph) => paragraph.trim().length > 0).length
    }
  };
}

function normalizeQuestion(question: string) {
  return question.replace(/^Quesion/i, "Question").replace(/^Queston/i, "Question").replace(/\s+/g, " ").trim();
}

function extractAnswerText(blockText: string) {
  const answerMatch = blockText.match(/^\s*An?sw?ser\s*:\s*([\s\S]*)$/im) ?? blockText.match(/^\s*Answer\s*:\s*([\s\S]*)$/im);
  const answerText = answerMatch?.[1] ?? blockText;

  return answerText
    .replace(/^\s*An?sw?ser\s*:\s*/i, "")
    .replace(/^\s*Answer\s*:\s*/i, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function buildUnitId(question: string, fallbackIndex: number) {
  const questionNumber = question.match(/^Question\s+(\d+)/i)?.[1];
  return questionNumber ? `question-${questionNumber}` : `question-${fallbackIndex + 1}`;
}

function createExcerpt(text: string) {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const excerpt = words.slice(0, 45).join(" ");
  return words.length > 45 ? `${excerpt}...` : excerpt;
}

function countWords(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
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
