import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  parseTjcOrgArticleProfile,
  TJC_ORG_BASIC_BELIEF_SOURCE_LINE,
  TJC_ORG_BASIC_BELIEF_SOURCE_URL
} from "./tjcOrgArticleProfile.js";

describe("parseTjcOrgArticleProfile", () => {
  it("standardizes IA website materials source metadata as Basic belief, IA site", () => {
    const parsed = parseTjcOrgArticleProfile({
      rawText: [
        "What is footwashing and when was it established?",
        "",
        "The Lord Jesus washed His disciples' feet and taught believers to receive footwashing."
      ].join("\n"),
      sourceFilePath: "data/raw-documents/IA website materials/footwashing.md",
      sourceFileName: "footwashing.md",
      extension: ".md"
    });

    assert.equal(parsed.documentType, "article");
    assert.equal(parsed.chunks.length, 1);
    assert.equal(parsed.chunks[0]?.metadata.source_label, TJC_ORG_BASIC_BELIEF_SOURCE_LINE);
    assert.equal(parsed.chunks[0]?.metadata.source_line, TJC_ORG_BASIC_BELIEF_SOURCE_LINE);
    assert.equal(parsed.chunks[0]?.metadata.source_url, TJC_ORG_BASIC_BELIEF_SOURCE_URL);
  });
});
