import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseProverbsNotesProfile } from "./proverbsNotesProfile.js";

describe("parseProverbsNotesProfile", () => {
  it("keeps every Proverbs chapter as exactly one chunk and merges repeated chapter headings", () => {
    const chapterHtml = Array.from({ length: 27 }, (_, index) => {
      const chapter = index + 5;
      const heading = chapter === 5 ? "&#31668;&#35328;&#31532;&#20116;&#31456;" : `箴言第${chapter}章`;
      const duplicateHeading = chapter === 24 ? "<p>箴言第二十四章</p>" : "";
      return `<p>${heading}</p>${duplicateHeading}<p>第${chapter}章内容</p><p>第二段</p>`;
    }).join("");

    const parsed = parseProverbsNotesProfile({
      rawHtml: `<html><body>${chapterHtml}</body></html>`,
      sourceFilePath: "data/raw-documents/proverbs-notes/proverbs.html",
      sourceFileName: "proverbs.html",
      translations: {
        5: "# Proverbs 5\n\nEnglish translation."
      }
    });

    assert.equal(parsed.chunks.length, 27);
    assert.equal(parsed.chunks[0]?.heading, "箴言第5章");
    assert.equal(parsed.chunks[0]?.chunkText, "第5章内容\n\n第二段");
    assert.equal(parsed.chunks[0]?.aiTranslationHeading, "Proverbs 5");
    assert.equal(parsed.chunks[0]?.aiTranslationText, "English translation.");
    assert.equal(parsed.chunks[19]?.topic, "Proverbs 24");
    assert.equal(parsed.chunks[19]?.metadata.chunk_part_count, 1);
    assert.equal(parsed.chunks[26]?.metadata.profile, "pastor_proverbs_notes");
  });

  it("rejects an incomplete chapter range", () => {
    assert.throws(
      () =>
        parseProverbsNotesProfile({
          rawHtml: "<p>箴言第5章</p><p>Only one chapter.</p>",
          sourceFilePath: "proverbs.html",
          sourceFileName: "proverbs.html"
        }),
      /missing chapter content/
    );
  });
});
