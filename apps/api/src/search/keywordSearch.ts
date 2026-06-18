import { sql } from "drizzle-orm";
import type { SearchQuery, SearchResponse } from "@truth-search/shared";
import { getDatabase } from "../db/client.js";

type SearchRow = {
  chunkId: string;
  documentId: string;
  heading: string | null;
  topic: string | null;
  documentTitle: string;
  documentType: string | null;
  documentDate: string | null;
  excerpt: string | null;
  headline: string | null;
  sourceFileName: string;
  keywords: string[];
  rank: string | number;
};

export async function searchKeywordDocuments(query: SearchQuery): Promise<SearchResponse> {
  const { db } = getDatabase();
  const queryTerms = getSimpleQueryTerms(query.q);

  const rows = await db.execute<SearchRow>(sql`
    with search_input as (
      select websearch_to_tsquery('english', ${query.q}) as query
    ),
    ranked_chunks as (
      select
        c.id as "chunkId",
        c.document_id as "documentId",
        c.heading,
        c.topic,
        d.title as "documentTitle",
        d.document_type as "documentType",
        d.date::text as "documentDate",
        c.excerpt,
        ts_headline(
          'english',
          c.chunk_text,
          search_input.query,
          'StartSel=[[, StopSel=]], MaxWords=34, MinWords=16, ShortWord=3, HighlightAll=false'
        ) as headline,
        d.source_file_name as "sourceFileName",
        c.keywords,
        ts_rank_cd(
          setweight(to_tsvector('english', coalesce(c.heading, '')), 'A') ||
          setweight(to_tsvector('english', coalesce(c.topic, '')), 'A') ||
          setweight(to_tsvector('english', array_to_string(c.keywords, ' ')), 'A') ||
          setweight(to_tsvector('english', coalesce(d.title, '')), 'B') ||
          setweight(to_tsvector('english', coalesce(d.description, '')), 'C') ||
          setweight(to_tsvector('english', coalesce(d.source_file_name, '')), 'D') ||
          setweight(to_tsvector('english', c.chunk_text), 'D'),
          search_input.query
        ) as rank
      from chunks c
      inner join documents d on d.id = c.document_id
      cross join search_input
      where
        setweight(to_tsvector('english', coalesce(c.heading, '')), 'A') ||
        setweight(to_tsvector('english', coalesce(c.topic, '')), 'A') ||
        setweight(to_tsvector('english', array_to_string(c.keywords, ' ')), 'A') ||
        setweight(to_tsvector('english', coalesce(d.title, '')), 'B') ||
        setweight(to_tsvector('english', coalesce(d.description, '')), 'C') ||
        setweight(to_tsvector('english', coalesce(d.source_file_name, '')), 'D') ||
        setweight(to_tsvector('english', c.chunk_text), 'D')
        @@ search_input.query
    )
    select *
    from ranked_chunks
    order by rank desc, "documentTitle" asc, "chunkId" asc
    limit ${query.limit}
  `);

  const results = rows.map((row) => ({
    chunkId: row.chunkId,
    documentId: row.documentId,
    heading: row.heading,
    topic: row.topic,
    documentTitle: row.documentTitle,
    documentType: row.documentType,
    documentDate: row.documentDate,
    excerpt: cleanExcerpt(row.headline ?? row.excerpt ?? ""),
    sourceFileName: row.sourceFileName,
    matchedKeywords: getMatchedKeywords(row.keywords, queryTerms),
    rank: Number(row.rank)
  }));

  return {
    query: query.q,
    resultCount: results.length,
    results
  };
}

function getSimpleQueryTerms(query: string) {
  return new Set(
    query
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .map((term) => term.trim())
      .filter((term) => term.length > 1)
  );
}

function getMatchedKeywords(keywords: string[], queryTerms: Set<string>) {
  if (queryTerms.size === 0) {
    return [];
  }

  return keywords.filter((keyword) => {
    const normalizedKeyword = keyword.toLowerCase();
    return [...queryTerms].some((term) => normalizedKeyword.includes(term));
  });
}

function cleanExcerpt(excerpt: string) {
  return excerpt.replace(/\s+/g, " ").trim();
}
