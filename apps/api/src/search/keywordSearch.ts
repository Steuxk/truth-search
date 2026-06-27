import { sql } from "drizzle-orm";
import {
  bibleReferenceRangesOverlap,
  detectBibleBookIntroductionQuery,
  parseBibleReferenceQuery,
  type BibleBookIntroduction,
  type BibleStudyGuideTopic,
  type ParsedBibleReference,
  type SearchQuery,
  type SearchResponse
} from "@truth-search/shared";
import { getDatabase } from "../db/client.js";
import { createEmbeddingService } from "../embeddings/index.js";
import { formatVector } from "../embeddings/reindexEmbeddings.js";

const KEYWORD_SCORE_WEIGHT = 0.65;
const SEMANTIC_SCORE_WEIGHT = 0.35;
const CANDIDATE_MULTIPLIER = 4;
const FEATURED_SOURCE_TYPES = new Set(["ia_official", "tjc_org"]);
const FEATURED_SOURCE_PRIORITIES = new Set(["official"]);

type SearchRow = {
  chunkId: string;
  documentId: string;
  heading: string | null;
  topic: string | null;
  documentTitle: string;
  documentType: string | null;
  documentDate: string | null;
  meetingDate: string | null;
  excerpt: string | null;
  headline: string | null;
  sourceFileName: string;
  sourceType: string | null;
  sourceName: string | null;
  sourcePriority: string | null;
  sourceLabel: string | null;
  sourceUrl: string | null;
  keywords: string[];
  keywordScore: string | number;
  semanticScore: string | number;
  combinedScore: string | number;
  matchSource: "keyword" | "semantic" | "hybrid";
};

type BookIntroductionRow = {
  bibleBook: string;
  author: string | null;
  recipients: string | null;
  date: string | null;
  purpose: string | null;
  uniqueCharacteristics: string | null;
  centralVerse: string | null;
  survey: string | null;
  sourceLabel: string | null;
  sourceFileName: string;
  sourceUrl: string | null;
};

type GuideTopicRow = {
  id: string;
  bibleBook: string;
  topicTitle: string;
  passageStartChapter: number | string;
  passageStartVerse: number | string | null;
  passageEndChapter: number | string;
  passageEndVerse: number | string | null;
  passageLabel: string;
  sourceUrl: string | null;
  sourceFileName: string | null;
  sourceLabel: string | null;
  orderIndex: number | string;
};

export async function searchHybridDocuments(query: SearchQuery): Promise<SearchResponse> {
  const { db } = getDatabase();
  const parsedReference = parseBibleReferenceQuery(query.q);
  const rankingQuery = expandBibleBookAliasesForSearch(query.q);
  const embeddingService = createEmbeddingService();
  const queryEmbedding = await embeddingService.embedText(rankingQuery);
  const queryTerms = getSimpleQueryTerms(rankingQuery);
  const candidateLimit = query.limit * CANDIDATE_MULTIPLIER;
  const rankedLimit = candidateLimit;

  const rows = await db.execute<SearchRow>(sql`
    with search_input as (
      select websearch_to_tsquery('english', ${rankingQuery}) as query
    ),
    scored_chunks as (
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
        ts_headline(
          'english',
          c.chunk_text,
          search_input.query,
          'StartSel=[[, StopSel=]], MaxWords=72, MinWords=28, ShortWord=3, HighlightAll=false'
        ) as headline,
        d.source_file_name as "sourceFileName",
        c.metadata ->> 'source_type' as "sourceType",
        c.metadata ->> 'source_name' as "sourceName",
        c.metadata ->> 'source_priority' as "sourcePriority",
        c.metadata ->> 'source_label' as "sourceLabel",
        c.metadata ->> 'source_url' as "sourceUrl",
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
        ) as keyword_rank,
        case
          when c.embedding is null then null
          else c.embedding <=> ${formatVector(queryEmbedding)}::vector
        end as semantic_distance
      from chunks c
      inner join documents d on d.id = c.document_id
      cross join search_input
      where coalesce(c.metadata ->> 'unit_type', '') not in ('book_introduction', 'guide_topic')
    ),
    keyword_candidates as (
      select *
      from scored_chunks
      where keyword_rank > 0
      order by keyword_rank desc, "documentTitle" asc, "chunkId" asc
      limit ${candidateLimit}
    ),
    semantic_candidates as (
      select *
      from scored_chunks
      where semantic_distance is not null
      order by semantic_distance asc, "documentTitle" asc, "chunkId" asc
      limit ${candidateLimit}
    ),
    candidates as (
      select * from keyword_candidates
      union
      select * from semantic_candidates
    ),
    normalized_scores as (
      select
        *,
        case
          when keyword_rank > 0 then keyword_rank / (keyword_rank + 1)
          else 0
        end as keyword_score,
        case
          when semantic_distance is null then 0
          else greatest(0, 1 - semantic_distance)
        end as semantic_score
      from candidates
    ),
    ranked_chunks as (
      select
        *,
        (${KEYWORD_SCORE_WEIGHT} * keyword_score) + (${SEMANTIC_SCORE_WEIGHT} * semantic_score) as combined_score,
        case
          when keyword_score > 0 and semantic_score > 0 then 'hybrid'
          when semantic_score > 0 then 'semantic'
          else 'keyword'
        end as match_source
      from normalized_scores
    )
    select
      "chunkId",
      "documentId",
      heading,
      topic,
      "documentTitle",
      "documentType",
      "documentDate",
      "meetingDate",
      excerpt,
      headline,
      "sourceFileName",
      "sourceType",
      "sourceName",
      "sourcePriority",
      "sourceLabel",
      "sourceUrl",
      keywords,
      keyword_score as "keywordScore",
      semantic_score as "semanticScore",
      combined_score as "combinedScore",
      match_source as "matchSource"
    from ranked_chunks
    order by combined_score desc, "documentTitle" asc, "chunkId" asc
    limit ${rankedLimit}
  `);

  const rankedResults = rows.map((row) => ({
    chunkId: row.chunkId,
    documentId: row.documentId,
    heading: row.heading,
    topic: row.topic,
    documentTitle: row.documentTitle,
    documentType: row.documentType,
    documentDate: row.documentDate,
    meetingDate: row.meetingDate,
    excerpt: cleanExcerpt(row.headline ?? row.excerpt ?? ""),
    sourceFileName: row.sourceFileName,
    sourceType: row.sourceType,
    sourceName: row.sourceName,
    sourcePriority: row.sourcePriority,
    sourceLabel: row.sourceLabel,
    sourceUrl: row.sourceUrl,
    matchedKeywords: getMatchedKeywords(row.keywords, queryTerms),
    rank: Number(row.combinedScore),
    keywordScore: Number(row.keywordScore),
    semanticScore: Number(row.semanticScore),
    combinedScore: Number(row.combinedScore),
    matchSource: row.matchSource,
    scoreExplanation: getScoreExplanation(row)
  }));
  const featuredResult = rankedResults.find(isRelevantFeaturedResult);
  const featuredResults = featuredResult ? [featuredResult] : [];
  const results = rankedResults
    .filter((result) => !featuredResult || result.chunkId !== featuredResult.chunkId)
    .slice(0, query.limit);

  return {
    query: query.q,
    resultCount: featuredResults.length + results.length,
    bookIntroduction: parsedReference ? null : await getBookIntroductionForQuery(query.q),
    guideTopics: parsedReference ? await getGuideTopicsForReference(parsedReference) : [],
    featuredResults,
    results
  };
}

export const searchKeywordDocuments = searchHybridDocuments;

function expandBibleBookAliasesForSearch(query: string) {
  const expansions = [
    { pattern: /\b1\s*cor\.?\b/i, fullBook: "1 Corinthians" },
    { pattern: /\b2\s*cor\.?\b/i, fullBook: "2 Corinthians" }
  ];
  const expandedTerms = expansions
    .filter(({ pattern, fullBook }) => pattern.test(query) && !new RegExp(`\\b${escapeRegExp(fullBook)}\\b`, "i").test(query))
    .map(({ fullBook }) => fullBook);

  return expandedTerms.length > 0 ? `${query} ${expandedTerms.join(" ")}` : query;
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

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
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

function isRelevantFeaturedResult(result: SearchResponse["results"][number]) {
  const hasOfficialSource =
    (result.sourceType ? FEATURED_SOURCE_TYPES.has(result.sourceType) : false) ||
    (result.sourcePriority ? FEATURED_SOURCE_PRIORITIES.has(result.sourcePriority) : false);

  return hasOfficialSource && result.keywordScore > 0;
}

function getScoreExplanation(row: SearchRow) {
  const keywordScore = Number(row.keywordScore);
  const semanticScore = Number(row.semanticScore);

  if (keywordScore > 0 && semanticScore > 0) {
    return "Keyword and placeholder semantic signals both contributed.";
  }

  if (semanticScore > 0) {
    return "Placeholder semantic match; no direct keyword match was found.";
  }

  return "Keyword match; no stored embedding contributed.";
}

async function getBookIntroductionForQuery(query: string): Promise<BibleBookIntroduction | null> {
  const bibleBook = detectBibleBookIntroductionQuery(query);

  if (!bibleBook) {
    return null;
  }

  const { db } = getDatabase();
  const rows = await db.execute<BookIntroductionRow>(sql`
    select
      c.metadata ->> 'bible_book' as "bibleBook",
      c.metadata ->> 'author' as author,
      c.metadata ->> 'recipients' as recipients,
      c.metadata ->> 'date' as date,
      c.metadata ->> 'purpose' as purpose,
      c.metadata ->> 'unique_characteristics' as "uniqueCharacteristics",
      c.metadata ->> 'central_verse' as "centralVerse",
      c.metadata ->> 'survey' as survey,
      c.metadata ->> 'source_label' as "sourceLabel",
      coalesce(c.metadata ->> 'source_file_name', d.source_file_name) as "sourceFileName",
      c.metadata ->> 'source_url' as "sourceUrl"
    from chunks c
    inner join documents d on d.id = c.document_id
    where c.metadata ->> 'unit_type' = 'book_introduction'
      and c.metadata ->> 'bible_book' = ${bibleBook}
    order by d.source_file_path asc, c.id asc
    limit 1
  `);

  const row = rows[0];

  if (!row) {
    return null;
  }

  return {
    bibleBook: row.bibleBook,
    author: row.author,
    recipients: row.recipients,
    date: row.date,
    purpose: row.purpose,
    uniqueCharacteristics: row.uniqueCharacteristics,
    centralVerse: row.centralVerse,
    survey: row.survey,
    sourceLabel: row.sourceLabel ?? `Bible study guide, ${row.bibleBook}`,
    sourceFileName: row.sourceFileName,
    sourceUrl: row.sourceUrl
  };
}

async function getGuideTopicsForReference(reference: ParsedBibleReference): Promise<BibleStudyGuideTopic[]> {
  const { db } = getDatabase();
  const rows = await db.execute<GuideTopicRow>(sql`
    select
      c.metadata ->> 'unit_id' as id,
      c.metadata ->> 'bible_book' as "bibleBook",
      c.metadata ->> 'topic_title' as "topicTitle",
      c.metadata ->> 'passage_start_chapter' as "passageStartChapter",
      c.metadata ->> 'passage_start_verse' as "passageStartVerse",
      c.metadata ->> 'passage_end_chapter' as "passageEndChapter",
      c.metadata ->> 'passage_end_verse' as "passageEndVerse",
      c.metadata ->> 'passage_label' as "passageLabel",
      c.metadata ->> 'source_url' as "sourceUrl",
      c.metadata ->> 'source_file_name' as "sourceFileName",
      c.metadata ->> 'source_label' as "sourceLabel",
      c.metadata ->> 'order_index' as "orderIndex"
    from chunks c
    where c.metadata ->> 'unit_type' = 'guide_topic'
      and c.metadata ->> 'bible_book' = ${reference.bibleBook}
    order by (c.metadata ->> 'order_index')::int asc, c.id asc
  `);

  return rows
    .map(mapGuideTopicRow)
    .filter((topic) =>
      bibleReferenceRangesOverlap(reference, {
        bibleBook: topic.bibleBook,
        startChapter: topic.passageStartChapter,
        startVerse: topic.passageStartVerse,
        endChapter: topic.passageEndChapter,
        endVerse: topic.passageEndVerse
      })
    );
}

function mapGuideTopicRow(row: GuideTopicRow): BibleStudyGuideTopic {
  return {
    id: row.id,
    bibleBook: row.bibleBook,
    topicTitle: row.topicTitle,
    passageStartChapter: Number(row.passageStartChapter),
    passageStartVerse: row.passageStartVerse === null ? null : Number(row.passageStartVerse),
    passageEndChapter: Number(row.passageEndChapter),
    passageEndVerse: row.passageEndVerse === null ? null : Number(row.passageEndVerse),
    passageLabel: row.passageLabel,
    sourceUrl: row.sourceUrl,
    sourceFileName: row.sourceFileName,
    sourceLabel: row.sourceLabel ?? row.passageLabel,
    orderIndex: Number(row.orderIndex)
  };
}
