import { z } from "zod";

const BIBLE_BOOKS = [
  "Genesis",
  "Exodus",
  "Leviticus",
  "Numbers",
  "Deuteronomy",
  "Joshua",
  "Judges",
  "Ruth",
  "1 Samuel",
  "2 Samuel",
  "1 Kings",
  "2 Kings",
  "1 Chronicles",
  "2 Chronicles",
  "Ezra",
  "Nehemiah",
  "Esther",
  "Job",
  "Psalms",
  "Proverbs",
  "Ecclesiastes",
  "Song of Solomon",
  "Isaiah",
  "Jeremiah",
  "Lamentations",
  "Ezekiel",
  "Daniel",
  "Hosea",
  "Joel",
  "Amos",
  "Obadiah",
  "Jonah",
  "Micah",
  "Nahum",
  "Habakkuk",
  "Zephaniah",
  "Haggai",
  "Zechariah",
  "Malachi",
  "Matthew",
  "Mark",
  "Luke",
  "John",
  "Acts",
  "Romans",
  "1 Corinthians",
  "2 Corinthians",
  "Galatians",
  "Ephesians",
  "Philippians",
  "Colossians",
  "1 Thessalonians",
  "2 Thessalonians",
  "1 Timothy",
  "2 Timothy",
  "Titus",
  "Philemon",
  "Hebrews",
  "James",
  "1 Peter",
  "2 Peter",
  "1 John",
  "2 John",
  "3 John",
  "Jude",
  "Revelation"
] as const;

const BIBLE_BOOK_ALIAS_ENTRIES: Array<[string, string]> = [
  ["gen", "Genesis"],
  ["gen.", "Genesis"],
  ["gn", "Genesis"],
  ["gn.", "Genesis"],
  ["ex", "Exodus"],
  ["ex.", "Exodus"],
  ["exod", "Exodus"],
  ["exod.", "Exodus"],
  ["lev", "Leviticus"],
  ["lev.", "Leviticus"],
  ["lv", "Leviticus"],
  ["lv.", "Leviticus"],
  ["num", "Numbers"],
  ["num.", "Numbers"],
  ["nm", "Numbers"],
  ["nm.", "Numbers"],
  ["deut", "Deuteronomy"],
  ["deut.", "Deuteronomy"],
  ["dt", "Deuteronomy"],
  ["dt.", "Deuteronomy"],
  ["josh", "Joshua"],
  ["josh.", "Joshua"],
  ["jos", "Joshua"],
  ["jos.", "Joshua"],
  ["jgs", "Joshua"],
  ["jgs.", "Joshua"],
  ["judg", "Judges"],
  ["judg.", "Judges"],
  ["jdg", "Judges"],
  ["jdg.", "Judges"],
  ["ru", "Ruth"],
  ["ru.", "Ruth"],
  ["1 sam", "1 Samuel"],
  ["1 sam.", "1 Samuel"],
  ["1 samuel", "1 Samuel"],
  ["first samuel", "1 Samuel"],
  ["i samuel", "1 Samuel"],
  ["2 sam", "2 Samuel"],
  ["2 sam.", "2 Samuel"],
  ["2 samuel", "2 Samuel"],
  ["second samuel", "2 Samuel"],
  ["ii samuel", "2 Samuel"],
  ["1 kgs", "1 Kings"],
  ["1 kgs.", "1 Kings"],
  ["1 kings", "1 Kings"],
  ["first kings", "1 Kings"],
  ["i kings", "1 Kings"],
  ["2 kgs", "2 Kings"],
  ["2 kgs.", "2 Kings"],
  ["2 kings", "2 Kings"],
  ["second kings", "2 Kings"],
  ["ii kings", "2 Kings"],
  ["1 chr", "1 Chronicles"],
  ["1 chr.", "1 Chronicles"],
  ["1 chron", "1 Chronicles"],
  ["1 chron.", "1 Chronicles"],
  ["1 chronicles", "1 Chronicles"],
  ["first chronicles", "1 Chronicles"],
  ["i chronicles", "1 Chronicles"],
  ["2 chr", "2 Chronicles"],
  ["2 chr.", "2 Chronicles"],
  ["2 chron", "2 Chronicles"],
  ["2 chron.", "2 Chronicles"],
  ["2 chronicles", "2 Chronicles"],
  ["second chronicles", "2 Chronicles"],
  ["ii chronicles", "2 Chronicles"],
  ["ezr", "Ezra"],
  ["ezr.", "Ezra"],
  ["neh", "Nehemiah"],
  ["neh.", "Nehemiah"],
  ["esth", "Esther"],
  ["esth.", "Esther"],
  ["est", "Esther"],
  ["est.", "Esther"],
  ["jb", "Job"],
  ["jb.", "Job"],
  ["psalm", "Psalms"],
  ["ps", "Psalms"],
  ["ps.", "Psalms"],
  ["pss", "Psalms"],
  ["pss.", "Psalms"],
  ["prov", "Proverbs"],
  ["prov.", "Proverbs"],
  ["pr", "Proverbs"],
  ["pr.", "Proverbs"],
  ["prv", "Proverbs"],
  ["prv.", "Proverbs"],
  ["eccles", "Ecclesiastes"],
  ["eccles.", "Ecclesiastes"],
  ["eccl", "Ecclesiastes"],
  ["eccl.", "Ecclesiastes"],
  ["song", "Song of Solomon"],
  ["song of songs", "Song of Solomon"],
  ["canticles", "Song of Solomon"],
  ["isa", "Isaiah"],
  ["isa.", "Isaiah"],
  ["is", "Isaiah"],
  ["is.", "Isaiah"],
  ["jer", "Jeremiah"],
  ["jer.", "Jeremiah"],
  ["lam", "Lamentations"],
  ["lam.", "Lamentations"],
  ["ezek", "Ezekiel"],
  ["ezek.", "Ezekiel"],
  ["ezk", "Ezekiel"],
  ["ezk.", "Ezekiel"],
  ["ez", "Ezekiel"],
  ["ez.", "Ezekiel"],
  ["dan", "Daniel"],
  ["dan.", "Daniel"],
  ["dn", "Daniel"],
  ["dn.", "Daniel"],
  ["hos", "Hosea"],
  ["hos.", "Hosea"],
  ["jl", "Joel"],
  ["jl.", "Joel"],
  ["am", "Amos"],
  ["am.", "Amos"],
  ["obad", "Obadiah"],
  ["obad.", "Obadiah"],
  ["ob", "Obadiah"],
  ["ob.", "Obadiah"],
  ["jon", "Jonah"],
  ["jon.", "Jonah"],
  ["mic", "Micah"],
  ["mic.", "Micah"],
  ["mi", "Micah"],
  ["mi.", "Micah"],
  ["nah", "Nahum"],
  ["nah.", "Nahum"],
  ["na", "Nahum"],
  ["na.", "Nahum"],
  ["hab", "Habakkuk"],
  ["hab.", "Habakkuk"],
  ["hb", "Habakkuk"],
  ["hb.", "Habakkuk"],
  ["zeph", "Zephaniah"],
  ["zeph.", "Zephaniah"],
  ["zep", "Zephaniah"],
  ["zep.", "Zephaniah"],
  ["hag", "Haggai"],
  ["hag.", "Haggai"],
  ["hg", "Haggai"],
  ["hg.", "Haggai"],
  ["zech", "Zechariah"],
  ["zech.", "Zechariah"],
  ["zec", "Zechariah"],
  ["zec.", "Zechariah"],
  ["mal", "Malachi"],
  ["mal.", "Malachi"],
  ["ml", "Malachi"],
  ["ml.", "Malachi"],
  ["matt", "Matthew"],
  ["matt.", "Matthew"],
  ["mt", "Matthew"],
  ["mt.", "Matthew"],
  ["mk", "Mark"],
  ["mk.", "Mark"],
  ["lk", "Luke"],
  ["lk.", "Luke"],
  ["jn", "John"],
  ["jn.", "John"],
  ["ac", "Acts"],
  ["ac.", "Acts"],
  ["rom", "Romans"],
  ["rom.", "Romans"],
  ["ro", "Romans"],
  ["ro.", "Romans"],
  ["1 cor", "1 Corinthians"],
  ["1 cor.", "1 Corinthians"],
  ["1 corinthians", "1 Corinthians"],
  ["first corinthians", "1 Corinthians"],
  ["i corinthians", "1 Corinthians"],
  ["2 cor", "2 Corinthians"],
  ["2 cor.", "2 Corinthians"],
  ["2 corinthians", "2 Corinthians"],
  ["second corinthians", "2 Corinthians"],
  ["ii corinthians", "2 Corinthians"],
  ["gal", "Galatians"],
  ["gal.", "Galatians"],
  ["ga", "Galatians"],
  ["ga.", "Galatians"],
  ["eph", "Ephesians"],
  ["eph.", "Ephesians"],
  ["phil", "Philippians"],
  ["phil.", "Philippians"],
  ["phl", "Philippians"],
  ["phl.", "Philippians"],
  ["php", "Philippians"],
  ["php.", "Philippians"],
  ["col", "Colossians"],
  ["col.", "Colossians"],
  ["1ts", "1 Thessalonians"],
  ["1ts.", "1 Thessalonians"],
  ["1 ts", "1 Thessalonians"],
  ["1 ts.", "1 Thessalonians"],
  ["1 thess", "1 Thessalonians"],
  ["1 thess.", "1 Thessalonians"],
  ["1 thessalonians", "1 Thessalonians"],
  ["first thessalonians", "1 Thessalonians"],
  ["i thessalonians", "1 Thessalonians"],
  ["2ts", "2 Thessalonians"],
  ["2ts.", "2 Thessalonians"],
  ["2 ts", "2 Thessalonians"],
  ["2 ts.", "2 Thessalonians"],
  ["2 thess", "2 Thessalonians"],
  ["2 thess.", "2 Thessalonians"],
  ["2 thessalonians", "2 Thessalonians"],
  ["second thessalonians", "2 Thessalonians"],
  ["ii thessalonians", "2 Thessalonians"],
  ["1ti", "1 Timothy"],
  ["1ti.", "1 Timothy"],
  ["1 ti", "1 Timothy"],
  ["1 ti.", "1 Timothy"],
  ["1 tim", "1 Timothy"],
  ["1 tim.", "1 Timothy"],
  ["1 timothy", "1 Timothy"],
  ["first timothy", "1 Timothy"],
  ["i timothy", "1 Timothy"],
  ["2ti", "2 Timothy"],
  ["2ti.", "2 Timothy"],
  ["2 ti", "2 Timothy"],
  ["2 ti.", "2 Timothy"],
  ["2 tim", "2 Timothy"],
  ["2 tim.", "2 Timothy"],
  ["2 timothy", "2 Timothy"],
  ["second timothy", "2 Timothy"],
  ["ii timothy", "2 Timothy"],
  ["tit", "Titus"],
  ["tit.", "Titus"],
  ["philem", "Philemon"],
  ["philem.", "Philemon"],
  ["phm", "Philemon"],
  ["phm.", "Philemon"],
  ["heb", "Hebrews"],
  ["heb.", "Hebrews"],
  ["jas", "James"],
  ["jas.", "James"],
  ["1pe", "1 Peter"],
  ["1pe.", "1 Peter"],
  ["1 pe", "1 Peter"],
  ["1 pe.", "1 Peter"],
  ["1 pet", "1 Peter"],
  ["1 pet.", "1 Peter"],
  ["1 peter", "1 Peter"],
  ["first peter", "1 Peter"],
  ["i peter", "1 Peter"],
  ["2pe", "2 Peter"],
  ["2pe.", "2 Peter"],
  ["2 pe", "2 Peter"],
  ["2 pe.", "2 Peter"],
  ["2 pet", "2 Peter"],
  ["2 pet.", "2 Peter"],
  ["2 peter", "2 Peter"],
  ["second peter", "2 Peter"],
  ["ii peter", "2 Peter"],
  ["1 jn", "1 John"],
  ["1 jn.", "1 John"],
  ["1 john", "1 John"],
  ["first john", "1 John"],
  ["i john", "1 John"],
  ["2 jn", "2 John"],
  ["2 jn.", "2 John"],
  ["2 john", "2 John"],
  ["second john", "2 John"],
  ["ii john", "2 John"],
  ["3 jn", "3 John"],
  ["3 jn.", "3 John"],
  ["3 john", "3 John"],
  ["third john", "3 John"],
  ["iii john", "3 John"],
  ["jud", "Jude"],
  ["jud.", "Jude"],
  ["rev", "Revelation"],
  ["rev.", "Revelation"],
  ["apocalypse", "Revelation"]
];

const BIBLE_BOOK_ALIASES: Record<string, string> = Object.fromEntries(BIBLE_BOOK_ALIAS_ENTRIES);

const BIBLE_BOOKS_BY_NORMALIZED_NAME = new Map<string, string>();

for (const book of BIBLE_BOOKS) {
  BIBLE_BOOKS_BY_NORMALIZED_NAME.set(normalizeBibleBookLookupKey(book), book);
}

for (const [alias, book] of Object.entries(BIBLE_BOOK_ALIASES)) {
  BIBLE_BOOKS_BY_NORMALIZED_NAME.set(normalizeBibleBookLookupKey(alias), book);
}

export const healthResponseSchema = z.object({
  status: z.literal("ok"),
  service: z.literal("truth-search-api"),
  timestamp: z.string().datetime(),
  database: z.object({
    status: z.enum(["ok", "error"]),
    message: z.string().optional()
  })
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const importedDocumentSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  sourceFilePath: z.string(),
  sourceFileName: z.string(),
  chunkCount: z.number().int().nonnegative()
});

export const importDocumentsResponseSchema = z.object({
  status: z.literal("ok"),
  documentsDirectory: z.string(),
  importedFileCount: z.number().int().nonnegative(),
  importedChunkCount: z.number().int().nonnegative(),
  skippedFileCount: z.number().int().nonnegative(),
  importedDocuments: z.array(importedDocumentSchema),
  skippedFiles: z.array(
    z.object({
      sourceFilePath: z.string(),
      reason: z.string()
    })
  )
});

export type ImportedDocument = z.infer<typeof importedDocumentSchema>;
export type ImportDocumentsResponse = z.infer<typeof importDocumentsResponseSchema>;

export const reindexEmbeddingsRequestSchema = z
  .object({
    all: z.boolean().default(false),
    batchSize: z.number().int().min(1).max(200).default(10)
  })
  .default({});

export const reindexEmbeddingsResponseSchema = z.object({
  status: z.literal("ok"),
  provider: z.string(),
  dimensions: z.number().int().positive(),
  totalChunkCount: z.number().int().nonnegative(),
  chunksNeedingEmbeddings: z.number().int().nonnegative(),
  processedChunkCount: z.number().int().nonnegative(),
  skippedChunkCount: z.number().int().nonnegative(),
  updatedChunkCount: z.number().int().nonnegative(),
  mode: z.enum(["missing", "all"])
});

export type ReindexEmbeddingsRequest = z.infer<typeof reindexEmbeddingsRequestSchema>;
export type ReindexEmbeddingsResponse = z.infer<typeof reindexEmbeddingsResponseSchema>;

export const SOURCE_FILTERS = [
  { id: "all", label: "All sources" },
  { id: "tr_minutes_usga", label: "TR-minutes USGA" },
  { id: "tr_ia", label: "TR IA" },
  { id: "tjc_org", label: "IA site" },
  { id: "tjc_sg", label: "tjc.SG site" },
  { id: "bsg", label: "BSG site" },
  { id: "prs_note", label: "Pr.'s note" }
] as const;

export const SOURCE_FILTER_PROFILE_MAP = {
  tr_minutes_usga: ["trc_meeting_minutes"],
  tr_ia: ["ia_trc_resolutions"],
  tjc_org: ["tjc_org_article", "offering_feast"],
  tjc_sg: ["tjc_sg_belief", "tjc_sg_bible_reading", "tjc_sg_doctrine_article"],
  bsg: ["tjc_bible_study_guide"],
  prs_note: ["pastor_proverbs_notes"]
} as const;

export const sourceFilterIdSchema = z.enum([
  "all",
  "tr_minutes_usga",
  "tr_ia",
  "tjc_org",
  "tjc_sg",
  "bsg",
  "prs_note"
]);

export type SourceFilterId = z.infer<typeof sourceFilterIdSchema>;

const SOURCE_FILTER_ID_SET = new Set<SourceFilterId>(SOURCE_FILTERS.map((filter) => filter.id));

export function normalizeSourceFilters(value: unknown): SourceFilterId[] {
  const values = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(",")
      : value == null
        ? ["all"]
        : [];
  const validFilters = values
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter((item): item is SourceFilterId => SOURCE_FILTER_ID_SET.has(item as SourceFilterId));

  if (validFilters.length === 0 || validFilters.includes("all")) {
    return ["all"];
  }

  return [...new Set(validFilters)];
}

export function toggleSourceFilter(selectedFilters: SourceFilterId[], toggledFilter: SourceFilterId): SourceFilterId[] {
  const normalizedSelectedFilters = normalizeSourceFilters(selectedFilters);

  if (toggledFilter === "all") {
    return ["all"];
  }

  const specificFilters = normalizedSelectedFilters.filter((filter) => filter !== "all");
  const nextFilters = specificFilters.includes(toggledFilter)
    ? specificFilters.filter((filter) => filter !== toggledFilter)
    : [...specificFilters, toggledFilter];

  return nextFilters.length > 0 ? nextFilters : ["all"];
}

export function sourceFiltersAllowBsg(selectedFilters: SourceFilterId[]) {
  const normalizedFilters = normalizeSourceFilters(selectedFilters);
  return normalizedFilters.includes("all") || normalizedFilters.includes("bsg");
}

export function getSourceFilterLabels(selectedFilters: SourceFilterId[]) {
  const normalizedFilters = normalizeSourceFilters(selectedFilters);
  return SOURCE_FILTERS.filter((filter) => normalizedFilters.includes(filter.id)).map((filter) => filter.label);
}

const sourceFiltersParamSchema = z.preprocess(normalizeSourceFilters, z.array(sourceFilterIdSchema).min(1));

export const searchQuerySchema = z
  .object({
    q: z
      .string()
      .trim()
      .min(1, "Search query is required")
      .max(200, "Search query must be 200 characters or less"),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    sources: sourceFiltersParamSchema.optional(),
    sourceFilters: sourceFiltersParamSchema.optional()
  })
  .transform(({ q, limit, sources, sourceFilters }) => ({
    q,
    limit,
    sourceFilters: normalizeSourceFilters(sourceFilters ?? sources)
  }));

export type SearchQuery = z.infer<typeof searchQuerySchema>;

export const searchResultSchema = z.object({
  chunkId: z.string().uuid(),
  documentId: z.string().uuid(),
  heading: z.string().nullable(),
  topic: z.string().nullable(),
  aiTranslationHeading: z.string().nullable(),
  aiTranslationText: z.string().nullable(),
  aiTranslationLanguage: z.string().nullable(),
  documentTitle: z.string(),
  documentType: z.string().nullable(),
  documentDate: z.string().nullable(),
  meetingDate: z.string().nullable(),
  excerpt: z.string(),
  sourceFileName: z.string(),
  sourceType: z.string().nullable(),
  sourceName: z.string().nullable(),
  sourcePriority: z.string().nullable(),
  sourceLabel: z.string().nullable(),
  sourceUrl: z.string().nullable(),
  matchedKeywords: z.array(z.string()),
  rank: z.number(),
  keywordScore: z.number(),
  semanticScore: z.number(),
  combinedScore: z.number(),
  matchSource: z.enum(["keyword", "semantic", "hybrid"]),
  scoreExplanation: z.string()
});

export const bibleBookIntroductionSchema = z.object({
  bibleBook: z.string(),
  author: z.string().nullable(),
  recipients: z.string().nullable(),
  date: z.string().nullable(),
  purpose: z.string().nullable(),
  setting: z.string().nullable(),
  uniqueCharacteristics: z.string().nullable(),
  centralVerse: z.string().nullable(),
  survey: z.string().nullable(),
  sourceLabel: z.string(),
  sourceFileName: z.string(),
  sourceUrl: z.string().nullable()
});

export const bibleStudyGuideTopicSchema = z.object({
  id: z.string(),
  bibleBook: z.string(),
  topicTitle: z.string(),
  passageStartChapter: z.number().int().positive(),
  passageStartVerse: z.number().int().positive().nullable(),
  passageEndChapter: z.number().int().positive(),
  passageEndVerse: z.number().int().positive().nullable(),
  passageLabel: z.string(),
  sourceUrl: z.string().nullable(),
  sourceFileName: z.string().nullable(),
  sourceLabel: z.string(),
  orderIndex: z.number().int().nonnegative()
});

export const searchResponseSchema = z.object({
  query: z.string(),
  resultCount: z.number().int().nonnegative(),
  bookIntroduction: bibleBookIntroductionSchema.nullable(),
  guideTopics: z.array(bibleStudyGuideTopicSchema),
  featuredResults: z.array(searchResultSchema),
  results: z.array(searchResultSchema)
});

export type BibleBookIntroduction = z.infer<typeof bibleBookIntroductionSchema>;
export type BibleStudyGuideTopic = z.infer<typeof bibleStudyGuideTopicSchema>;
export type SearchResult = z.infer<typeof searchResultSchema>;
export type SearchResponse = z.infer<typeof searchResponseSchema>;

export const uuidRouteParamSchema = z.object({
  id: z.string().uuid()
});

export type UuidRouteParam = z.infer<typeof uuidRouteParamSchema>;

export const chunkDetailQuerySchema = z.object({
  q: z.string().trim().min(1).max(200).optional(),
  rank: z.coerce.number().int().min(1).max(50).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  sources: sourceFiltersParamSchema.optional(),
  sourceFilters: sourceFiltersParamSchema.optional()
}).transform(({ q, rank, limit, sources, sourceFilters }) => ({
  q,
  rank,
  limit,
  sourceFilters: normalizeSourceFilters(sourceFilters ?? sources)
}));

export type ChunkDetailQuery = z.infer<typeof chunkDetailQuerySchema>;

export const documentSummarySchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  sourceFileName: z.string(),
  sourceFilePath: z.string(),
  documentType: z.string().nullable(),
  date: z.string().nullable(),
  description: z.string().nullable(),
  chunkCount: z.number().int().nonnegative(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime()
});

export const documentChunkSummarySchema = z.object({
  id: z.string().uuid(),
  documentId: z.string().uuid(),
  chunkIndex: z.number().int().nonnegative(),
  heading: z.string().nullable(),
  topic: z.string().nullable(),
  excerpt: z.string().nullable(),
  bibleReferences: z.array(z.string()),
  keywords: z.array(z.string()),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime()
});

export const documentsListResponseSchema = z.object({
  documents: z.array(documentSummarySchema)
});

export const documentDetailResponseSchema = z.object({
  document: documentSummarySchema,
  chunks: z.array(documentChunkSummarySchema)
});

export const chunkDocumentSchema = documentSummarySchema.omit({
  chunkCount: true
});

export const chunkContextSchema = z.object({
  id: z.string().uuid(),
  documentId: z.string().uuid(),
  chunkIndex: z.number().int().nonnegative(),
  heading: z.string().nullable(),
  topic: z.string().nullable(),
  chunkText: z.string(),
  aiTranslationHeading: z.string().nullable(),
  aiTranslationText: z.string().nullable(),
  aiTranslationLanguage: z.string().nullable(),
  excerpt: z.string().nullable(),
  bibleReferences: z.array(z.string()),
  keywords: z.array(z.string()),
  metadata: z.record(z.unknown()),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime()
});

export const chunkDetailResponseSchema = z.object({
  chunk: chunkContextSchema,
  document: chunkDocumentSchema,
  previousChunk: chunkContextSchema.nullable(),
  nextChunk: chunkContextSchema.nullable(),
  searchContext: z
    .object({
      currentResult: searchResultSchema,
      previousSearchResult: searchResultSchema.nullable(),
      nextSearchResult: searchResultSchema.nullable(),
      query: z.string(),
      resultIndex: z.number().int().positive(),
      resultCount: z.number().int().nonnegative()
    })
    .nullable()
});

export type DocumentSummary = z.infer<typeof documentSummarySchema>;
export type DocumentChunkSummary = z.infer<typeof documentChunkSummarySchema>;
export type DocumentsListResponse = z.infer<typeof documentsListResponseSchema>;
export type DocumentDetailResponse = z.infer<typeof documentDetailResponseSchema>;
export type ChunkDocument = z.infer<typeof chunkDocumentSchema>;
export type ChunkContext = z.infer<typeof chunkContextSchema>;
export type ChunkDetailResponse = z.infer<typeof chunkDetailResponseSchema>;

export function normalizeBibleBookName(value: string | null | undefined) {
  const normalized = normalizeBibleBookLookupKey(value ?? "");
  return BIBLE_BOOKS_BY_NORMALIZED_NAME.get(normalized) ?? null;
}

export function detectBibleBookIntroductionQuery(query: string) {
  const normalized = normalizeBibleBookSearchText(query);
  const exactBook = normalizeBibleBookName(normalized);

  if (exactBook) {
    return exactBook;
  }

  const overviewPatterns = [
    /^introduction to (?:the book of )?(.+)$/,
    /^overview of (?:the book of )?(.+)$/,
    /^about (?:the book of )?(.+)$/,
    /^who wrote (.+)$/,
    /^purpose of (.+)$/
  ];

  for (const pattern of overviewPatterns) {
    const match = normalized.match(pattern);
    const book = match?.[1] ? normalizeBibleBookName(match[1]) : null;

    if (book) {
      return book;
    }
  }

  return null;
}

export function expandBibleBookAliasesForSearchText(query: string) {
  let expandedQuery = query;

  for (const [alias, book] of BIBLE_BOOK_ALIAS_ENTRIES) {
    if (bookAlreadyAppearsInSearchText(expandedQuery, book) || !aliasAppearsInSearchText(expandedQuery, alias)) {
      continue;
    }

    expandedQuery = replaceAliasInSearchText(expandedQuery, alias, book);
  }

  return expandedQuery;
}

export type ParsedBibleReference = {
  bibleBook: string;
  startChapter: number;
  startVerse: number | null;
  endChapter: number;
  endVerse: number | null;
};

export function parseBibleReferenceQuery(query: string): ParsedBibleReference | null {
  const normalized = normalizeBibleBookSearchText(query)
    .replace(/\bchapters?\b/g, "chapter")
    .replace(/\bchs?\b/g, "chapter")
    .replace(/\bverses?\b/g, "verse")
    .replace(/\s+/g, " ")
    .trim();

  for (const [bookKey, bibleBook] of getBibleBookLookupEntriesByLength()) {
    if (normalized !== bookKey && !normalized.startsWith(`${bookKey} `)) {
      continue;
    }

    const referenceText = normalized.slice(bookKey.length).trim();
    const parsedRange = parseBiblePassageRange(referenceText, bibleBook);

    if (parsedRange) {
      return parsedRange;
    }
  }

  return null;
}

export function parseBiblePassageRange(reference: string, bibleBook: string): ParsedBibleReference | null {
  const normalized = reference
    .trim()
    .toLowerCase()
    .replace(/[—–-]/g, "-")
    .replace(/\bchapter\b/g, " ")
    .replace(/\bch\b/g, " ")
    .replace(/\bverse\b/g, ":")
    .replace(/\s*:\s*/g, ":")
    .replace(/\s*-\s*/g, "-")
    .replace(/\s+/g, " ")
    .trim();

  if (!normalized) {
    return null;
  }

  const match = normalized.match(/^(\d+)(?::(\d+))?(?:-(\d+)(?::(\d+))?)?$/);

  if (!match) {
    return null;
  }

  const startChapter = Number(match[1]);
  const startVerse = match[2] ? Number(match[2]) : null;
  let endChapter = startChapter;
  let endVerse: number | null = startVerse;

  if (match[3]) {
    if (startVerse !== null && match[4]) {
      endChapter = Number(match[3]);
      endVerse = Number(match[4]);
    } else if (startVerse !== null) {
      endVerse = Number(match[3]);
    } else {
      endChapter = Number(match[3]);
      endVerse = null;
    }
  }

  if (!isPositiveReferencePart(startChapter) || !isPositiveReferencePart(endChapter)) {
    return null;
  }

  if ((startVerse !== null && !isPositiveReferencePart(startVerse)) || (endVerse !== null && !isPositiveReferencePart(endVerse))) {
    return null;
  }

  if (
    compareBibleReferencePoints(
      { chapter: startChapter, verse: startVerse, boundary: "start" },
      { chapter: endChapter, verse: endVerse, boundary: "end" }
    ) > 0
  ) {
    return null;
  }

  return {
    bibleBook,
    startChapter,
    startVerse,
    endChapter,
    endVerse
  };
}

export function formatBiblePassageLabel(reference: ParsedBibleReference) {
  const start = `${reference.startChapter}${reference.startVerse === null ? "" : `:${reference.startVerse}`}`;
  const sameStartAndEnd = reference.startChapter === reference.endChapter && reference.startVerse === reference.endVerse;

  if (sameStartAndEnd || (reference.startVerse === null && reference.endChapter === reference.startChapter && reference.endVerse === null)) {
    return `${reference.bibleBook} ${start}`;
  }

  const end =
    reference.endChapter === reference.startChapter && reference.startVerse !== null
      ? String(reference.endVerse)
      : `${reference.endChapter}${reference.endVerse === null ? "" : `:${reference.endVerse}`}`;

  return `${reference.bibleBook} ${start}–${end}`;
}

export function bibleReferenceRangesOverlap(left: ParsedBibleReference, right: ParsedBibleReference) {
  if (left.bibleBook !== right.bibleBook) {
    return false;
  }

  return (
    compareBibleReferencePoints(referenceStartPoint(left), referenceEndPoint(right)) <= 0 &&
    compareBibleReferencePoints(referenceStartPoint(right), referenceEndPoint(left)) <= 0
  );
}

export function truncateWords(text: string, maxWords: number) {
  const words = text.trim().split(/\s+/).filter(Boolean);

  if (words.length <= maxWords) {
    return text;
  }

  return `${words.slice(0, maxWords).join(" ").replace(/\s+$/, "").replace(/\.\.\.$/, "")}...`;
}

function getBibleBookLookupEntriesByLength() {
  return [...BIBLE_BOOKS_BY_NORMALIZED_NAME.entries()].sort((left, right) => right[0].length - left[0].length);
}

function isPositiveReferencePart(value: number) {
  return Number.isInteger(value) && value > 0;
}

function referenceStartPoint(reference: ParsedBibleReference) {
  return {
    chapter: reference.startChapter,
    verse: reference.startVerse,
    boundary: "start" as const
  };
}

function referenceEndPoint(reference: ParsedBibleReference) {
  return {
    chapter: reference.endChapter,
    verse: reference.endVerse,
    boundary: "end" as const
  };
}

function compareBibleReferencePoints(
  left: { chapter: number; verse: number | null; boundary: "start" | "end" },
  right: { chapter: number; verse: number | null; boundary: "start" | "end" }
) {
  if (left.chapter !== right.chapter) {
    return left.chapter - right.chapter;
  }

  return pointVerseValue(left.verse, left.boundary) - pointVerseValue(right.verse, right.boundary);
}

function pointVerseValue(verse: number | null, boundary: "start" | "end") {
  return verse ?? (boundary === "start" ? 0 : Number.MAX_SAFE_INTEGER);
}

function aliasAppearsInSearchText(query: string, alias: string) {
  const normalizedAlias = normalizeSearchAlias(alias);
  const match = query.match(aliasSearchRegExp(alias));

  if (!match) {
    return false;
  }

  if (normalizedAlias === "is" || normalizedAlias === "am") {
    const matchStart = match.index ?? 0;
    return Boolean(match[2]) || /^\s*\d/.test(query.slice(matchStart + match[0].length));
  }

  return true;
}

function replaceAliasInSearchText(query: string, alias: string, book: string) {
  return query.replace(aliasSearchRegExp(alias, "gi"), (_match, prefix: string, _period: string | undefined, suffix: string) => {
    const trailingSpace = suffix && /\s/.test(suffix) ? suffix : `${suffix} `;
    return `${prefix}${book}${trailingSpace}`;
  }).replace(/\s+/g, " ").trim();
}

function aliasSearchRegExp(alias: string, flags = "i") {
  const aliasPattern = normalizeSearchAlias(alias)
    .split(/\s+/)
    .map(escapeRegExp)
    .join("\\s*");
  return new RegExp(`(^|[^a-z0-9])${aliasPattern}(\\.)?($|[^a-z0-9])`, flags);
}

function normalizeSearchAlias(alias: string) {
  return alias.trim().replace(/\./g, "");
}

function bookAlreadyAppearsInSearchText(query: string, book: string) {
  const bookPattern = escapeRegExp(book).replace(/\s+/g, "\\s+");
  return new RegExp(`(^|[^a-z0-9])${bookPattern}($|[^a-z0-9])`, "i").test(query);
}

function normalizeBibleBookSearchText(value: string) {
  return value
    .trim()
    .replace(/([1-3])(?=[A-Za-z])/g, "$1 ")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function normalizeBibleBookLookupKey(value: string) {
  return normalizeBibleBookSearchText(value)
    .replace(/\b(?:the|book of)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
