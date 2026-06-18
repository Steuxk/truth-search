CREATE INDEX "chunks_keyword_search_idx" ON "chunks" USING gin (
        (
          setweight(to_tsvector('english', coalesce("heading", '')), 'A') ||
          setweight(to_tsvector('english', coalesce("topic", '')), 'A') ||
        /*setweight(to_tsvector('english', array_to_string("keywords", ' ')), 'A') || */
          setweight(to_tsvector('english', "chunk_text"), 'D')
        )
      );

