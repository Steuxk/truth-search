import { sql } from "drizzle-orm";
import type { DatabaseOverviewResponse, DatabaseTableName, DatabaseTableResponse } from "@truth-search/shared";
import { getDatabase } from "../db/client.js";
import { chunks, documents } from "../db/schema.js";

const tableDescriptions: Record<DatabaseTableName, string> = {
  documents: "Imported source document metadata",
  chunks: "Searchable source chunks and retrieval metadata"
};

const tableColumns: Record<DatabaseTableName, string[]> = {
  documents: [
    "id",
    "title",
    "sourceFileName",
    "sourceFilePath",
    "documentType",
    "date",
    "description",
    "createdAt",
    "updatedAt"
  ],
  chunks: [
    "id",
    "documentId",
    "chunkIndex",
    "heading",
    "topic",
    "chunkText",
    "excerpt",
    "bibleReferences",
    "keywords",
    "metadata",
    "hasEmbedding",
    "createdAt",
    "updatedAt"
  ]
};

type CountRow = {
  count: string | number;
};

type DocumentDatabaseRow = {
  id: string;
  title: string;
  sourceFileName: string;
  sourceFilePath: string;
  documentType: string | null;
  date: string | null;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type ChunkDatabaseRow = {
  id: string;
  documentId: string;
  chunkIndex: number;
  heading: string | null;
  topic: string | null;
  chunkText: string;
  excerpt: string | null;
  bibleReferences: string[];
  keywords: string[];
  metadata: Record<string, unknown>;
  hasEmbedding: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export async function getDatabaseOverview(): Promise<DatabaseOverviewResponse> {
  const [documentCount, chunkCount] = await Promise.all([countRows("documents"), countRows("chunks")]);

  return {
    tables: [
      {
        name: "documents",
        rowCount: documentCount,
        description: tableDescriptions.documents
      },
      {
        name: "chunks",
        rowCount: chunkCount,
        description: tableDescriptions.chunks
      }
    ]
  };
}

export async function getDatabaseTableRows({
  limit,
  offset,
  table
}: {
  table: DatabaseTableName;
  limit: number;
  offset: number;
}): Promise<DatabaseTableResponse> {
  const [totalRows, rows] = await Promise.all([countRows(table), readRows(table, limit, offset)]);

  return {
    table,
    columns: tableColumns[table],
    rows,
    totalRows,
    limit,
    offset
  };
}

async function countRows(table: DatabaseTableName) {
  const { db } = getDatabase();

  const rows =
    table === "documents"
      ? await db.execute<CountRow>(sql`select count(*) as count from ${documents}`)
      : await db.execute<CountRow>(sql`select count(*) as count from ${chunks}`);

  return Number(rows[0]?.count ?? 0);
}

async function readRows(table: DatabaseTableName, limit: number, offset: number) {
  const { db } = getDatabase();

  if (table === "documents") {
    const rows = await db
      .select({
        id: documents.id,
        title: documents.title,
        sourceFileName: documents.sourceFileName,
        sourceFilePath: documents.sourceFilePath,
        documentType: documents.documentType,
        date: documents.date,
        description: documents.description,
        createdAt: documents.createdAt,
        updatedAt: documents.updatedAt
      })
      .from(documents)
      .orderBy(documents.title, documents.sourceFileName)
      .limit(limit)
      .offset(offset);

    return rows.map(mapDocumentRow);
  }

  const rows = await db
    .select({
      id: chunks.id,
      documentId: chunks.documentId,
      chunkIndex: chunks.chunkIndex,
      heading: chunks.heading,
      topic: chunks.topic,
      chunkText: chunks.chunkText,
      excerpt: chunks.excerpt,
      bibleReferences: chunks.bibleReferences,
      keywords: chunks.keywords,
      metadata: chunks.metadata,
      hasEmbedding: sql<boolean>`${chunks.embedding} is not null`,
      createdAt: chunks.createdAt,
      updatedAt: chunks.updatedAt
    })
    .from(chunks)
    .orderBy(chunks.createdAt, chunks.chunkIndex)
    .limit(limit)
    .offset(offset);

  return rows.map(mapChunkRow);
}

function mapDocumentRow(row: DocumentDatabaseRow): Record<string, unknown> {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString()
  };
}

function mapChunkRow(row: ChunkDatabaseRow): Record<string, unknown> {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString()
  };
}
