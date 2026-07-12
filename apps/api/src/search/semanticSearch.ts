import { sql } from "drizzle-orm";
import { normalizeSourceFilters, type SearchQuery, type SearchResponse } from "@truth-search/shared";
import { getDatabase } from "../db/client.js";
import { createEmbeddingService } from "../embeddings/index.js";
import { formatVector } from "../embeddings/reindexEmbeddings.js";
import { buildSourceProfileFilterSql } from "./sourceFilters.js";

const TJC_ORG_BASIC_BELIEF_SOURCE_LABEL = "Basic belief, IA site";
const TJC_ORG_BASIC_BELIEF_SOURCE_URL = "https://tjc.org/intro-to-basic-beliefs/";
const OFFERING_FEAST_SOURCE_LABEL = "Offering and Feast, IA site";
const OFFERING_FEAST_SOURCE_URL =
  "https://ia.tjc.org/elibrary/ContentDetail.aspx?ItemID=14133&TOC=14133;14116;14117;14118;14119;14120;14121;14122;14124;14125;14126;14129;14130;14131&langid=1";

type SemanticSearchRow = {
  chunkId: string;
  documentId: string;
  heading: string | null;
  topic: string | null;
  aiTranslationHeading: string | null;
  aiTranslationText: string | null;
  aiTranslationLanguage: string | null;
  documentTitle: string;
  documentType: string | null;
  documentDate: string | null;
  meetingDate: string | null;
  excerpt: string | null;
  sourceFileName: string;
  sourceType: string | null;
  sourceName: string | null;
  sourcePriority: string | null;
  sourceLabel: string | null;
  sourceUrl: string | null;
  keywords: string[];
  distance: string | number;
};

export async function searchSemanticDocuments(query: SearchQuery): Promise<SearchResponse> {
  const { db } = getDatabase();
  const embeddingService = createEmbeddingService();
  const queryEmbedding = await embeddingService.embedText(query.q);
  const sourceProfileFilter = buildSourceProfileFilterSql(normalizeSourceFilters(query.sourceFilters));

  const rows = await db.execute<SemanticSearchRow>(sql`
    select
      c.id as "chunkId",
      c.document_id as "documentId",
      c.heading,
      c.topic,
      c.ai_translation_heading as "aiTranslationHeading",
      c.ai_translation_text as "aiTranslationText",
      c.ai_translation_language as "aiTranslationLanguage",
      d.title as "documentTitle",
      d.document_type as "documentType",
      d.date::text as "documentDate",
      c.metadata ->> 'meeting_date' as "meetingDate",
      c.excerpt,
      d.source_file_name as "sourceFileName",
      c.metadata ->> 'source_type' as "sourceType",
      c.metadata ->> 'source_name' as "sourceName",
      c.metadata ->> 'source_priority' as "sourcePriority",
      ${canonicalSourceLabelSql()} as "sourceLabel",
      ${canonicalSourceUrlSql()} as "sourceUrl",
      c.keywords,
      c.embedding <=> ${formatVector(queryEmbedding)}::vector as distance
    from chunks c
    inner join documents d on d.id = c.document_id
    where c.embedding is not null
      and coalesce(c.metadata ->> 'unit_type', '') not in ('book_introduction', 'guide_topic')
      and ${sourceProfileFilter}
    order by c.embedding <=> ${formatVector(queryEmbedding)}::vector, "documentTitle" asc, "chunkId" asc
    limit ${query.limit}
  `);

  const results = rows.map((row) => ({
    keywordScore: 0,
    semanticScore: 1 - Number(row.distance),
    combinedScore: 1 - Number(row.distance),
    matchSource: "semantic" as const,
    scoreExplanation: "Semantic similarity match; no keyword score was calculated for this helper.",
    chunkId: row.chunkId,
    documentId: row.documentId,
    heading: row.heading,
    topic: row.topic,
    aiTranslationHeading: row.aiTranslationHeading,
    aiTranslationText: row.aiTranslationText,
    aiTranslationLanguage: row.aiTranslationLanguage,
    documentTitle: row.documentTitle,
    documentType: row.documentType,
    documentDate: row.documentDate,
    meetingDate: row.meetingDate,
    excerpt: row.aiTranslationText ?? row.excerpt ?? "",
    sourceFileName: row.sourceFileName,
    sourceType: row.sourceType,
    sourceName: row.sourceName,
    sourcePriority: row.sourcePriority,
    sourceLabel: row.sourceLabel,
    sourceUrl: row.sourceUrl,
    matchedKeywords: [],
    rank: 1 - Number(row.distance)
  }));

  return {
    query: query.q,
    resultCount: results.length,
    bookIntroduction: null,
    guideTopics: [],
    featuredResults: [],
    results
  };
}

function canonicalSourceLabelSql() {
  return sql`
    coalesce(
      c.metadata ->> 'source_line',
      c.metadata ->> 'source_label',
      case
        when c.metadata ->> 'profile' = 'tjc_org_article' then ${TJC_ORG_BASIC_BELIEF_SOURCE_LABEL}
        when c.metadata ->> 'profile' = 'offering_feast' then ${OFFERING_FEAST_SOURCE_LABEL}
        else null
      end
    )
  `;
}

function canonicalSourceUrlSql() {
  return sql`
    coalesce(
      c.metadata ->> 'source_url',
      case
        when c.metadata ->> 'profile' = 'tjc_org_article' then ${TJC_ORG_BASIC_BELIEF_SOURCE_URL}
        when c.metadata ->> 'profile' = 'offering_feast' then ${OFFERING_FEAST_SOURCE_URL}
        else null
      end
    )
  `;
}
