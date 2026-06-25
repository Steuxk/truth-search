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

const BIBLE_BOOK_ALIASES: Record<string, string> = {
  "1 samuel": "1 Samuel",
  "first samuel": "1 Samuel",
  "i samuel": "1 Samuel",
  "2 samuel": "2 Samuel",
  "second samuel": "2 Samuel",
  "ii samuel": "2 Samuel",
  "1 kings": "1 Kings",
  "first kings": "1 Kings",
  "i kings": "1 Kings",
  "2 kings": "2 Kings",
  "second kings": "2 Kings",
  "ii kings": "2 Kings",
  "1 chronicles": "1 Chronicles",
  "first chronicles": "1 Chronicles",
  "i chronicles": "1 Chronicles",
  "2 chronicles": "2 Chronicles",
  "second chronicles": "2 Chronicles",
  "ii chronicles": "2 Chronicles",
  "song of songs": "Song of Solomon",
  canticles: "Song of Solomon",
  "1 corinthians": "1 Corinthians",
  "first corinthians": "1 Corinthians",
  "i corinthians": "1 Corinthians",
  "2 corinthians": "2 Corinthians",
  "second corinthians": "2 Corinthians",
  "ii corinthians": "2 Corinthians",
  "1 thessalonians": "1 Thessalonians",
  "first thessalonians": "1 Thessalonians",
  "i thessalonians": "1 Thessalonians",
  "2 thessalonians": "2 Thessalonians",
  "second thessalonians": "2 Thessalonians",
  "ii thessalonians": "2 Thessalonians",
  "1 timothy": "1 Timothy",
  "first timothy": "1 Timothy",
  "i timothy": "1 Timothy",
  "2 timothy": "2 Timothy",
  "second timothy": "2 Timothy",
  "ii timothy": "2 Timothy",
  "1 peter": "1 Peter",
  "first peter": "1 Peter",
  "i peter": "1 Peter",
  "2 peter": "2 Peter",
  "second peter": "2 Peter",
  "ii peter": "2 Peter",
  "1 john": "1 John",
  "first john": "1 John",
  "i john": "1 John",
  "2 john": "2 John",
  "second john": "2 John",
  "ii john": "2 John",
  "3 john": "3 John",
  "third john": "3 John",
  "iii john": "3 John",
  apocalypse: "Revelation"
};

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
    batchSize: z.number().int().min(1).max(200).default(50)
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

export const searchQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .min(1, "Search query is required")
    .max(200, "Search query must be 200 characters or less"),
  limit: z.coerce.number().int().min(1).max(50).default(20)
});

export type SearchQuery = z.infer<typeof searchQuerySchema>;

export const searchResultSchema = z.object({
  chunkId: z.string().uuid(),
  documentId: z.string().uuid(),
  heading: z.string().nullable(),
  topic: z.string().nullable(),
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
  uniqueCharacteristics: z.string().nullable(),
  centralVerse: z.string().nullable(),
  survey: z.string().nullable(),
  sourceLabel: z.string(),
  sourceFileName: z.string(),
  sourceUrl: z.string().nullable()
});

export const searchResponseSchema = z.object({
  query: z.string(),
  resultCount: z.number().int().nonnegative(),
  bookIntroduction: bibleBookIntroductionSchema.nullable(),
  featuredResults: z.array(searchResultSchema),
  results: z.array(searchResultSchema)
});

export type BibleBookIntroduction = z.infer<typeof bibleBookIntroductionSchema>;
export type SearchResult = z.infer<typeof searchResultSchema>;
export type SearchResponse = z.infer<typeof searchResponseSchema>;

export const uuidRouteParamSchema = z.object({
  id: z.string().uuid()
});

export type UuidRouteParam = z.infer<typeof uuidRouteParamSchema>;

export const chunkDetailQuerySchema = z.object({
  q: z.string().trim().min(1).max(200).optional(),
  rank: z.coerce.number().int().min(1).max(50).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20)
});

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

export function truncateWords(text: string, maxWords: number) {
  const words = text.trim().split(/\s+/).filter(Boolean);

  if (words.length <= maxWords) {
    return text;
  }

  return `${words.slice(0, maxWords).join(" ").replace(/\s+$/, "").replace(/\.\.\.$/, "")}...`;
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
