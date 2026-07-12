import { sql } from "drizzle-orm";
import {
  bibleReferenceRangesOverlap,
  detectBibleBookIntroductionQuery,
  expandBibleBookAliasesForSearchText,
  normalizeSourceFilters,
  normalizeBibleBookName,
  parseBibleReferenceQuery,
  sourceFiltersAllowBsg,
  type BibleBookIntroduction,
  type BibleStudyGuideTopic,
  type ParsedBibleReference,
  type SourceFilterId,
  type SearchQuery,
  type SearchResponse
} from "@truth-search/shared";
import { getDatabase } from "../db/client.js";
import { createEmbeddingService } from "../embeddings/index.js";
import { formatVector } from "../embeddings/reindexEmbeddings.js";
import { buildSourceProfileFilterSql, sourceFiltersAllowProfile } from "./sourceFilters.js";

const KEYWORD_SCORE_WEIGHT = 0.65;
const SEMANTIC_SCORE_WEIGHT = 0.35;
const CANDIDATE_MULTIPLIER = 4;
const FEATURED_SOURCE_TYPES = new Set(["ia_official", "tjc_org"]);
const FEATURED_SOURCE_PRIORITIES = new Set(["official"]);
const TJC_ORG_BASIC_BELIEF_SOURCE_LABEL = "Basic belief, IA site";
const TJC_ORG_BASIC_BELIEF_SOURCE_URL = "https://tjc.org/intro-to-basic-beliefs/";
const OFFERING_FEAST_SOURCE_LABEL = "Offering and Feast, IA site";
const OFFERING_FEAST_SOURCE_URL =
  "https://ia.tjc.org/elibrary/ContentDetail.aspx?ItemID=14133&TOC=14133;14116;14117;14118;14119;14120;14121;14122;14124;14125;14126;14129;14130;14131&langid=1";
const JESUS_CHRIST_FEATURED_QUERIES = new Set(["jesus", "christ", "jesus christ", "one true god"]);
const ONE_TRUE_CHURCH_FEATURED_QUERIES = new Set(["church", "true church", "true jesus church"]);
const WATER_BAPTISM_FEATURED_QUERIES = new Set(["baptism", "water baptism"]);
const HOLY_SPIRIT_FEATURED_QUERIES = new Set(["spirit", "holy spirit"]);
const FOOTWASHING_FEATURED_QUERIES = new Set(["foot wash", "footwashing", "foot washing"]);
const HOLY_COMMUNION_FEATURED_QUERIES = new Set(["communion", "holy communion"]);
const SALVATION_BY_GRACE_FEATURED_QUERIES = new Set(["salvation", "salvation by grace", "grace", "saved by grace"]);
const SECOND_COMING_FEATURED_QUERIES = new Set([
  "christ coming",
  "christ s second coming",
  "coming of christ",
  "lord s second coming",
  "judgement day",
  "second coming",
  "the lord s return",
  "jesus s second coming",
  "lord second coming",
  "jesus second coming"
]);
const TJC_SG_BELIEF_SOURCE_LABEL = "tjc.sg - what we believe";

type SearchRow = {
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
  headline: string | null;
  translationHeadline: string | null;
  sourceFileName: string;
  sourceType: string | null;
  sourceName: string | null;
  sourcePriority: string | null;
  sourceLabel: string | null;
  sourceUrl: string | null;
  keywords: string[];
  translationKeywordRank: string | number;
  keywordScore: string | number;
  semanticScore: string | number;
  combinedScore: string | number;
  bibleReadingBoost: string | number;
  matchSource: "keyword" | "semantic" | "hybrid";
};

type BookIntroductionRow = {
  bibleBook: string;
  author: string | null;
  recipients: string | null;
  date: string | null;
  purpose: string | null;
  setting: string | null;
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

type PreferredBeliefRow = {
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
};

export async function searchHybridDocuments(query: SearchQuery): Promise<SearchResponse> {
  const { db } = getDatabase();
  const parsedReference = parseBibleReferenceQuery(query.q);
  const preferredBibleReadingReference = getPreferredBibleReadingReference(parsedReference);
  const bibleBookFilter = parsedReference?.bibleBook ?? normalizeBibleBookName(query.q);
  const sourceFilters = normalizeSourceFilters(query.sourceFilters);
  const sourceProfileFilter = buildSourceProfileFilterSql(sourceFilters);
  const rankingQuery = expandBibleBookAliasesForSearchText(query.q);
  const embeddingService = createEmbeddingService();
  const queryEmbedding = await embeddingService.embedText(rankingQuery);
  const queryTerms = getSimpleQueryTerms(rankingQuery);
  const sourceTextMatchQuery = containsCjkText(query.q) ? `%${query.q.trim()}%` : null;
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
        c.ai_translation_heading as "aiTranslationHeading",
        c.ai_translation_text as "aiTranslationText",
        c.ai_translation_language as "aiTranslationLanguage",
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
        ts_headline(
          'english',
          coalesce(c.ai_translation_text, ''),
          search_input.query,
          'StartSel=[[, StopSel=]], MaxWords=72, MinWords=28, ShortWord=3, HighlightAll=false'
        ) as "translationHeadline",
        d.source_file_name as "sourceFileName",
        c.metadata ->> 'source_type' as "sourceType",
        c.metadata ->> 'source_name' as "sourceName",
        c.metadata ->> 'source_priority' as "sourcePriority",
        ${canonicalSourceLabelSql()} as "sourceLabel",
        ${canonicalSourceUrlSql()} as "sourceUrl",
        c.keywords,
        case
          when ${preferredBibleReadingReference?.bibleBook ?? null}::text is not null
            and c.metadata ->> 'profile' = 'tjc_sg_bible_reading'
            and c.metadata ->> 'bible_book' = ${preferredBibleReadingReference?.bibleBook ?? null}
            and (c.metadata ->> 'passage_start_chapter')::int <= ${preferredBibleReadingReference?.chapter ?? null}::int
            and (c.metadata ->> 'passage_end_chapter')::int >= ${preferredBibleReadingReference?.chapter ?? null}::int
          then 1
          else 0
        end as bible_reading_boost,
        case
          when ${sourceTextMatchQuery}::text is not null and c.chunk_text ilike ${sourceTextMatchQuery}
          then 1
          else 0
        end as source_text_match_score,
        ts_rank_cd(
          setweight(to_tsvector('english', coalesce(c.ai_translation_heading, '')), 'A') ||
          setweight(to_tsvector('english', coalesce(c.ai_translation_text, '')), 'C'),
          search_input.query
        ) as translation_keyword_rank,
        ts_rank_cd(
          setweight(to_tsvector('english', coalesce(c.heading, '')), 'A') ||
          setweight(to_tsvector('english', coalesce(c.topic, '')), 'A') ||
          setweight(to_tsvector('english', coalesce(c.ai_translation_heading, '')), 'A') ||
          setweight(to_tsvector('english', array_to_string(c.keywords, ' ')), 'A') ||
          setweight(to_tsvector('english', coalesce(d.title, '')), 'B') ||
          setweight(to_tsvector('english', coalesce(d.description, '')), 'C') ||
          setweight(to_tsvector('english', coalesce(c.ai_translation_text, '')), 'C') ||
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
        and (${bibleBookFilter}::text is null or c.metadata ->> 'bible_book' = ${bibleBookFilter})
        and ${sourceProfileFilter}
    ),
    keyword_candidates as (
      select *
      from scored_chunks
      where keyword_rank > 0 or source_text_match_score > 0
      order by greatest(keyword_rank, source_text_match_score) desc, "documentTitle" asc, "chunkId" asc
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
          when greatest(keyword_rank, source_text_match_score) > 0
            then greatest(keyword_rank, source_text_match_score) / (greatest(keyword_rank, source_text_match_score) + 1)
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
      "aiTranslationHeading",
      "aiTranslationText",
      "aiTranslationLanguage",
      "documentTitle",
      "documentType",
      "documentDate",
      "meetingDate",
      excerpt,
      headline,
      "translationHeadline",
      "sourceFileName",
      "sourceType",
      "sourceName",
      "sourcePriority",
      "sourceLabel",
      "sourceUrl",
      keywords,
      translation_keyword_rank as "translationKeywordRank",
      keyword_score as "keywordScore",
      semantic_score as "semanticScore",
      combined_score as "combinedScore",
      bible_reading_boost as "bibleReadingBoost",
      match_source as "matchSource"
    from ranked_chunks
    order by bible_reading_boost desc, combined_score desc, "documentTitle" asc, "chunkId" asc
    limit ${rankedLimit}
  `);

  const rankedResults = rows.map((row) => ({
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
    excerpt: getResultExcerpt(row),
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
  const preferredFeaturedResult = await getPreferredBeliefFeaturedResult(query.q, rankedResults, sourceFilters);
  const featuredResult = preferredFeaturedResult ?? rankedResults.find(isRelevantFeaturedResult);
  const featuredResults = featuredResult ? [featuredResult] : [];
  const results = rankedResults
    .filter((result) => !featuredResult || result.chunkId !== featuredResult.chunkId)
    .slice(0, query.limit);

  return {
    query: query.q,
    resultCount: featuredResults.length + results.length,
    bookIntroduction: parsedReference || !sourceFiltersAllowBsg(sourceFilters) ? null : await getBookIntroductionForQuery(query.q),
    guideTopics: parsedReference && sourceFiltersAllowBsg(sourceFilters) ? await getGuideTopicsForReference(parsedReference) : [],
    featuredResults,
    results
  };
}

function getPreferredBibleReadingReference(reference: ParsedBibleReference | null) {
  if (
    !reference ||
    reference.startVerse !== null ||
    reference.endVerse !== null ||
    reference.startChapter !== reference.endChapter
  ) {
    return null;
  }

  return {
    bibleBook: reference.bibleBook,
    chapter: reference.startChapter
  };
}

export const searchKeywordDocuments = searchHybridDocuments;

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

function getResultExcerpt(row: SearchRow) {
  if (row.documentType === "belief_article") {
    return cleanExcerpt(row.excerpt ?? "");
  }

  if (row.aiTranslationText && (Number(row.translationKeywordRank) > 0 || row.matchSource === "semantic")) {
    return cleanExcerpt(row.translationHeadline || row.aiTranslationText);
  }

  return cleanExcerpt(row.headline ?? row.excerpt ?? "");
}

function containsCjkText(text: string) {
  return /[\u3400-\u9fff]/u.test(text);
}

function isRelevantFeaturedResult(result: SearchResponse["results"][number]) {
  const hasOfficialSource =
    (result.sourceType ? FEATURED_SOURCE_TYPES.has(result.sourceType) : false) ||
    (result.sourcePriority ? FEATURED_SOURCE_PRIORITIES.has(result.sourcePriority) : false);

  return hasOfficialSource && result.keywordScore > 0;
}

async function getPreferredBeliefFeaturedResult(
  query: string,
  rankedResults: SearchResponse["results"],
  sourceFilters: SourceFilterId[]
) {
  const targetTitle = getPreferredBeliefTitle(query);

  if (!targetTitle || !sourceFiltersAllowProfile(sourceFilters, "tjc_sg_belief")) {
    return null;
  }

  const rankedResult = rankedResults.find(
    (result) => result.sourceLabel === TJC_SG_BELIEF_SOURCE_LABEL && result.documentTitle === targetTitle
  );

  if (rankedResult) {
    return {
      ...rankedResult,
      rank: Math.max(rankedResult.rank, 1),
      combinedScore: Math.max(rankedResult.combinedScore, 1),
      scoreExplanation: "Featured official doctrine page for this search."
    };
  }

  const { db } = getDatabase();
  const rows = await db.execute<PreferredBeliefRow>(sql`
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
      c.keywords
    from chunks c
    inner join documents d on d.id = c.document_id
    where c.metadata ->> 'profile' = 'tjc_sg_belief'
      and d.title = ${targetTitle}
    order by c.chunk_index asc
    limit 1
  `);
  const row = rows[0];

  if (!row) {
    return null;
  }

  return {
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
    excerpt: cleanExcerpt(row.excerpt ?? ""),
    sourceFileName: row.sourceFileName,
    sourceType: row.sourceType,
    sourceName: row.sourceName,
    sourcePriority: row.sourcePriority,
    sourceLabel: row.sourceLabel,
    sourceUrl: row.sourceUrl,
    matchedKeywords: [],
    rank: 1,
    keywordScore: 1,
    semanticScore: 0,
    combinedScore: 1,
    matchSource: "keyword" as const,
    scoreExplanation: "Featured official doctrine page for this search."
  };
}

function getPreferredBeliefTitle(query: string) {
  const normalizedQuery = query.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");

  if (JESUS_CHRIST_FEATURED_QUERIES.has(normalizedQuery)) {
    return "Jesus Christ";
  }

  if (ONE_TRUE_CHURCH_FEATURED_QUERIES.has(normalizedQuery)) {
    return "One True Church";
  }

  if (WATER_BAPTISM_FEATURED_QUERIES.has(normalizedQuery)) {
    return "Water Baptism";
  }

  if (HOLY_SPIRIT_FEATURED_QUERIES.has(normalizedQuery)) {
    return "Holy Spirit";
  }

  if (FOOTWASHING_FEATURED_QUERIES.has(normalizedQuery)) {
    return "Footwashing";
  }

  if (HOLY_COMMUNION_FEATURED_QUERIES.has(normalizedQuery)) {
    return "Holy Communion";
  }

  if (SALVATION_BY_GRACE_FEATURED_QUERIES.has(normalizedQuery)) {
    return "Salvation By Grace";
  }

  if (SECOND_COMING_FEATURED_QUERIES.has(normalizedQuery)) {
    return "Second Coming";
  }

  return null;
}

function getScoreExplanation(row: SearchRow) {
  const keywordScore = Number(row.keywordScore);
  const semanticScore = Number(row.semanticScore);

  if (keywordScore > 0 && semanticScore > 0) {
    return "Keyword and semantic similarity signals both contributed.";
  }

  if (semanticScore > 0) {
    return "Semantic similarity match; no direct keyword match was found.";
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
      c.metadata ->> 'setting' as setting,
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
    setting: row.setting,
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
