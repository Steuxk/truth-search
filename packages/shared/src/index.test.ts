import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as contracts from "./index.js";

const uuid = "11111111-1111-4111-8111-111111111111";
const timestamp = "2026-06-22T12:00:00.000Z";

describe("shared API contracts", () => {
  it("accepts a source-traceable search response", () => {
    const parsed = contracts.searchResponseSchema.parse({
      query: "foot washing",
      resultCount: 1,
      featuredResults: [],
      results: [
        {
          chunkId: uuid,
          documentId: uuid,
          heading: "John 13",
          topic: "Foot washing",
          documentTitle: "Study Notes",
          documentType: "markdown",
          documentDate: null,
          meetingDate: "April 2, 2006",
          excerpt: "A source excerpt with [[foot washing]] highlighted.",
          sourceFileName: "study.md",
          sourceType: null,
          sourceName: null,
          sourcePriority: null,
          sourceLabel: null,
          sourceUrl: null,
          matchedKeywords: ["foot washing"],
          rank: 0.75,
          keywordScore: 0.8,
          semanticScore: 0.4,
          combinedScore: 0.75,
          matchSource: "hybrid",
          scoreExplanation: "Keyword and semantic signals both contributed."
        }
      ]
    });

    assert.equal(parsed.results[0].documentTitle, "Study Notes");
    assert.equal(parsed.results[0].sourceFileName, "study.md");
    assert.equal(parsed.results[0].meetingDate, "April 2, 2006");
  });

  it("coerces and bounds public query parameters", () => {
    assert.deepEqual(contracts.searchQuerySchema.parse({ q: "  baptism  ", limit: "3" }), {
      q: "baptism",
      limit: 3
    });

    assert.equal(contracts.searchQuerySchema.safeParse({ q: "", limit: 20 }).success, false);
    assert.equal(contracts.searchQuerySchema.safeParse({ q: "valid", limit: 51 }).success, false);
  });

  it("keeps document and chunk context responses tied to source metadata", () => {
    const parsed = contracts.chunkDetailResponseSchema.parse({
      chunk: {
        id: uuid,
        documentId: uuid,
        chunkIndex: 0,
        heading: "Doctrine",
        topic: "Doctrine",
        chunkText: "Original source text.",
        excerpt: "Original source text.",
        bibleReferences: ["John 13"],
        keywords: ["washing"],
        metadata: { page: 4 },
        createdAt: timestamp,
        updatedAt: timestamp
      },
      document: {
        id: uuid,
        title: "Document Title",
        sourceFileName: "document.md",
        sourceFilePath: "data/documents/document.md",
        documentType: "markdown",
        date: null,
        description: null,
        createdAt: timestamp,
        updatedAt: timestamp
      },
      previousChunk: null,
      nextChunk: null,
      searchContext: null
    });

    assert.equal(parsed.document.sourceFilePath, "data/documents/document.md");
    assert.deepEqual(parsed.chunk.bibleReferences, ["John 13"]);
  });

  it("does not export debug database viewer contracts", () => {
    assert.equal("databaseOverviewResponseSchema" in contracts, false);
    assert.equal("databaseTableResponseSchema" in contracts, false);
    assert.equal("databaseTableQuerySchema" in contracts, false);
  });
});
