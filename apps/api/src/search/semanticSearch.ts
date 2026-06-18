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
  excerpt: string | null;
  sourceFileName: string;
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
      c.excerpt,
      d.source_file_name as "sourceFileName",
      c.keywords,
      c.embedding <=> ${formatVector(queryEmbedding)}::vector as distance
    from chunks c
    inner join documents d on d.id = c.document_id
    where c.embedding is not null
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
    excerpt: row.excerpt ?? "",
    sourceFileName: row.sourceFileName,
    matchedKeywords: [],
    rank: 1 - Number(row.distance)
  }));

  return {
    query: query.q,
    resultCount: results.length,
    results
  };
}
