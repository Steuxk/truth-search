import { sql } from "drizzle-orm";
import type { SearchQuery, SearchResponse } from "@truth-search/shared";
import { getDatabase } from "../db/client.js";
import { createEmbeddingService } from "../embeddings/index.js";
import { formatVector } from "../embeddings/reindexEmbeddings.js";

type SemanticSearchRow = {
  chunkId: string;
  documentId: string;
  heading: string | null;
  topic: string | null;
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

  const rows = await db.execute<SemanticSearchRow>(sql`
    select
      c.id as "chunkId",
      c.document_id as "documentId",
      c.heading,
      c.topic,
      d.title as "documentTitle",
      d.document_type as "documentType",
      d.date::text as "documentDate",
      c.metadata ->> 'meeting_date' as "meetingDate",
      c.excerpt,
      d.source_file_name as "sourceFileName",
      c.metadata ->> 'source_type' as "sourceType",
      c.metadata ->> 'source_name' as "sourceName",
      c.metadata ->> 'source_priority' as "sourcePriority",
      c.metadata ->> 'source_label' as "sourceLabel",
      c.metadata ->> 'source_url' as "sourceUrl",
      c.keywords,
      c.embedding <=> ${formatVector(queryEmbedding)}::vector as distance
    from chunks c
    inner join documents d on d.id = c.document_id
    where c.embedding is not null
      and coalesce(c.metadata ->> 'unit_type', '') not in ('book_introduction', 'guide_topic')
    order by c.embedding <=> ${formatVector(queryEmbedding)}::vector, "documentTitle" asc, "chunkId" asc
    limit ${query.limit}
  `);

  const results = rows.map((row) => ({
    keywordScore: 0,
    semanticScore: 1 - Number(row.distance),
    combinedScore: 1 - Number(row.distance),
    matchSource: "semantic" as const,
    scoreExplanation: "Placeholder semantic match; no keyword score was calculated for this helper.",
    chunkId: row.chunkId,
    documentId: row.documentId,
    heading: row.heading,
    topic: row.topic,
    documentTitle: row.documentTitle,
    documentType: row.documentType,
    documentDate: row.documentDate,
    meetingDate: row.meetingDate,
    excerpt: row.excerpt ?? "",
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
