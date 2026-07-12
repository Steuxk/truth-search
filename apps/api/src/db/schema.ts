import { relations, sql } from "drizzle-orm";
import { date, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid, vector } from "drizzle-orm/pg-core";

export const EMBEDDING_DIMENSIONS = 384;

export const documents = pgTable(
  "documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    sourceFileName: text("source_file_name").notNull(),
    sourceFilePath: text("source_file_path").notNull(),
    documentType: text("document_type"),
    date: date("date", { mode: "string" }),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex("documents_source_file_path_idx").on(table.sourceFilePath),
    index("documents_title_idx").on(table.title)
  ]
);

export const chunks = pgTable(
  "chunks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    chunkIndex: integer("chunk_index").notNull(),
    heading: text("heading"),
    topic: text("topic"),
    chunkText: text("chunk_text").notNull(),
    aiTranslationHeading: text("ai_translation_heading"),
    aiTranslationText: text("ai_translation_text"),
    aiTranslationLanguage: text("ai_translation_language"),
    excerpt: text("excerpt"),
    bibleReferences: text("bible_references").array().notNull().default(sql`'{}'::text[]`),
    keywords: text("keywords").array().notNull().default(sql`'{}'::text[]`),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default(sql`'{}'::jsonb`),
    embedding: vector("embedding", { dimensions: EMBEDDING_DIMENSIONS }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex("chunks_document_id_chunk_index_idx").on(table.documentId, table.chunkIndex),
    index("chunks_document_id_idx").on(table.documentId),
    index("chunks_keyword_search_idx").using(
      "gin",
      sql`
        (
          setweight(to_tsvector('english', coalesce(${table.heading}, '')), 'A') ||
          setweight(to_tsvector('english', coalesce(${table.topic}, '')), 'A') ||
          setweight(to_tsvector('english', coalesce(${table.aiTranslationHeading}, '')), 'A') ||
          setweight(to_tsvector('english', coalesce(${table.aiTranslationText}, '')), 'C') ||
          setweight(to_tsvector('english', ${table.chunkText}), 'D')
        )
      `
    )
  ]
);

export const documentsRelations = relations(documents, ({ many }) => ({
  chunks: many(chunks)
}));

export const chunksRelations = relations(chunks, ({ one }) => ({
  document: one(documents, {
    fields: [chunks.documentId],
    references: [documents.id]
  })
}));

export type Document = typeof documents.$inferSelect;
export type NewDocument = typeof documents.$inferInsert;
export type Chunk = typeof chunks.$inferSelect;
export type NewChunk = typeof chunks.$inferInsert;
