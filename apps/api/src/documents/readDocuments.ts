import { eq, sql } from "drizzle-orm";
import type {
  ChunkDetailQuery,
  ChunkDetailResponse,
  ChunkContext,
  DocumentChunkSummary,
  DocumentDetailResponse,
  DocumentsListResponse,
  DocumentSummary
} from "@truth-search/shared";
import { getDatabase } from "../db/client.js";
import { chunks, documents } from "../db/schema.js";
import { searchHybridDocuments } from "../search/keywordSearch.js";

type DocumentRow = {
  id: string;
  title: string;
  sourceFileName: string;
  sourceFilePath: string;
  documentType: string | null;
  date: string | null;
  description: string | null;
  chunkCount: string | number;
  createdAt: Date;
  updatedAt: Date;
};

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotFoundError";
  }
}

export async function listDocuments(): Promise<DocumentsListResponse> {
  const { db } = getDatabase();

  const rows = await db.execute<DocumentRow>(sql`
    select
      d.id,
      d.title,
      d.source_file_name as "sourceFileName",
      d.source_file_path as "sourceFilePath",
      d.document_type as "documentType",
      d.date::text as date,
      d.description,
      count(c.id) as "chunkCount",
      d.created_at as "createdAt",
      d.updated_at as "updatedAt"
    from documents d
    left join chunks c on c.document_id = d.id
    where coalesce(d.document_type, '') not in ('bible_book_introduction', 'bible_study_guide_topics')
    group by d.id
    order by d.title asc, d.source_file_name asc
  `);

  return {
    documents: rows.map(mapDocumentRow)
  };
}

export async function getDocumentDetail(documentId: string): Promise<DocumentDetailResponse> {
  const { db } = getDatabase();

  const rows = await db.execute<DocumentRow>(sql`
    select
      d.id,
      d.title,
      d.source_file_name as "sourceFileName",
      d.source_file_path as "sourceFilePath",
      d.document_type as "documentType",
      d.date::text as date,
      d.description,
      count(c.id) as "chunkCount",
      d.created_at as "createdAt",
      d.updated_at as "updatedAt"
    from documents d
    left join chunks c on c.document_id = d.id
    where d.id = ${documentId}
    group by d.id
  `);

  const document = rows[0];

  if (!document) {
    throw new NotFoundError("Document not found");
  }

  const chunkRows = await db
    .select({
      id: chunks.id,
      documentId: chunks.documentId,
      chunkIndex: chunks.chunkIndex,
      heading: chunks.heading,
      topic: chunks.topic,
      excerpt: chunks.excerpt,
      bibleReferences: chunks.bibleReferences,
      keywords: chunks.keywords,
      createdAt: chunks.createdAt,
      updatedAt: chunks.updatedAt
    })
    .from(chunks)
    .where(eq(chunks.documentId, documentId))
    .orderBy(chunks.chunkIndex);

  return {
    document: mapDocumentRow(document),
    chunks: chunkRows.map(mapDocumentChunkSummary)
  };
}

export async function getChunkDetail(chunkId: string, query?: ChunkDetailQuery): Promise<ChunkDetailResponse> {
  const { db } = getDatabase();

  const chunkRows = await db
    .select()
    .from(chunks)
    .where(eq(chunks.id, chunkId))
    .limit(1);

  const chunk = chunkRows[0];

  if (!chunk) {
    throw new NotFoundError("Chunk not found");
  }

  const documentRows = await db
    .select()
    .from(documents)
    .where(eq(documents.id, chunk.documentId))
    .limit(1);

  const document = documentRows[0];

  if (!document) {
    throw new NotFoundError("Source document not found");
  }

  const contextRows = await db
    .select()
    .from(chunks)
    .where(eq(chunks.documentId, chunk.documentId))
    .orderBy(chunks.chunkIndex);

  const currentIndex = contextRows.findIndex((row) => row.id === chunk.id);

  return {
    chunk: mapChunkContext(chunk),
    document: {
      id: document.id,
      title: document.title,
      sourceFileName: document.sourceFileName,
      sourceFilePath: document.sourceFilePath,
      documentType: document.documentType,
      date: document.date,
      description: document.description,
      createdAt: document.createdAt.toISOString(),
      updatedAt: document.updatedAt.toISOString()
    },
    previousChunk: currentIndex > 0 ? mapChunkContext(contextRows[currentIndex - 1]) : null,
    nextChunk: currentIndex >= 0 && currentIndex < contextRows.length - 1 ? mapChunkContext(contextRows[currentIndex + 1]) : null,
    searchContext: query?.q ? await getSearchContext(chunkId, query) : null
  };
}

async function getSearchContext(chunkId: string, query: ChunkDetailQuery): Promise<ChunkDetailResponse["searchContext"]> {
  if (!query.q) {
    return null;
  }

  const searchResponse = await searchHybridDocuments({
    q: query.q,
    limit: query.limit,
    sourceFilters: query.sourceFilters
  });
  const visibleResults = [...searchResponse.featuredResults, ...searchResponse.results];
  const currentResultIndex = visibleResults.findIndex((result) => result.chunkId === chunkId);

  if (currentResultIndex === -1) {
    return null;
  }

  const hasSearchNeighbors = visibleResults.length > 1;

  return {
    currentResult: visibleResults[currentResultIndex],
    previousSearchResult: hasSearchNeighbors
      ? visibleResults[currentResultIndex > 0 ? currentResultIndex - 1 : visibleResults.length - 1]
      : null,
    nextSearchResult:
      hasSearchNeighbors ? visibleResults[currentResultIndex < visibleResults.length - 1 ? currentResultIndex + 1 : 0] : null,
    query: searchResponse.query,
    resultIndex: currentResultIndex + 1,
    resultCount: searchResponse.resultCount
  };
}

function mapDocumentRow(row: DocumentRow): DocumentSummary {
  return {
    id: row.id,
    title: row.title,
    sourceFileName: row.sourceFileName,
    sourceFilePath: row.sourceFilePath,
    documentType: row.documentType,
    date: row.date,
    description: row.description,
    chunkCount: Number(row.chunkCount),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString()
  };
}

function mapDocumentChunkSummary(row: {
  id: string;
  documentId: string;
  chunkIndex: number;
  heading: string | null;
  topic: string | null;
  excerpt: string | null;
  bibleReferences: string[];
  keywords: string[];
  createdAt: Date;
  updatedAt: Date;
}): DocumentChunkSummary {
  return {
    id: row.id,
    documentId: row.documentId,
    chunkIndex: row.chunkIndex,
    heading: row.heading,
    topic: row.topic,
    excerpt: row.excerpt,
    bibleReferences: row.bibleReferences,
    keywords: row.keywords,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString()
  };
}

function mapChunkContext(row: typeof chunks.$inferSelect): ChunkContext {
  return {
    id: row.id,
    documentId: row.documentId,
    chunkIndex: row.chunkIndex,
    heading: row.heading,
    topic: row.topic,
    chunkText: row.chunkText,
    aiTranslationHeading: row.aiTranslationHeading,
    aiTranslationText: row.aiTranslationText,
    aiTranslationLanguage: row.aiTranslationLanguage,
    excerpt: row.excerpt,
    bibleReferences: row.bibleReferences,
    keywords: row.keywords,
    metadata: row.metadata,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString()
  };
}
