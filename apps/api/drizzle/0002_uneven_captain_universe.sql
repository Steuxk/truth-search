DROP INDEX "chunks_keyword_search_idx";--> statement-breakpoint
ALTER TABLE "chunks" ADD COLUMN "ai_translation_heading" text;--> statement-breakpoint
ALTER TABLE "chunks" ADD COLUMN "ai_translation_text" text;--> statement-breakpoint
ALTER TABLE "chunks" ADD COLUMN "ai_translation_language" text;--> statement-breakpoint
UPDATE "chunks"
SET
  "ai_translation_heading" = CASE
    WHEN "metadata" ->> 'ai_translation_text' ~ '^\s*(\*\*)?\s*#{1,6}\s+'
      THEN NULLIF(
        btrim(
          regexp_replace(
            regexp_replace(split_part("metadata" ->> 'ai_translation_text', E'\n', 1), '^\s*(\*\*)?\s*#{1,6}\s+', ''),
            '\s*(\*\*)?\s*$',
            ''
          )
        ),
        ''
      )
    ELSE NULL
  END,
  "ai_translation_text" = CASE
    WHEN "metadata" ->> 'ai_translation_text' ~ '^\s*(\*\*)?\s*#{1,6}\s+'
      THEN NULLIF(btrim(regexp_replace("metadata" ->> 'ai_translation_text', '^[^\n]*(\n|$)', '')), '')
    ELSE NULLIF(btrim("metadata" ->> 'ai_translation_text'), '')
  END,
  "ai_translation_language" = 'en',
  "embedding" = NULL,
  "metadata" = "metadata" - 'ai_translation_text' - 'ai_translation_label'
WHERE "metadata" ? 'ai_translation_text'
  AND NULLIF(btrim("metadata" ->> 'ai_translation_text'), '') IS NOT NULL;--> statement-breakpoint
CREATE INDEX "chunks_keyword_search_idx" ON "chunks" USING gin (
        (
          setweight(to_tsvector('english', coalesce("heading", '')), 'A') ||
          setweight(to_tsvector('english', coalesce("topic", '')), 'A') ||
          setweight(to_tsvector('english', coalesce("ai_translation_heading", '')), 'A') ||
          setweight(to_tsvector('english', coalesce("ai_translation_text", '')), 'C') ||
          setweight(to_tsvector('english', "chunk_text"), 'D')
        )
      );
