import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  generateSourceLabel,
  isIgnoredBibleStudyGuideSectionHeading,
  normalizeBiblePassageReference,
  parseTjcBibleStudyGuideProfile
} from "./tjcBibleStudyGuideProfile.js";

const fixtureHtml = `
<!doctype html>
<html>
  <head>
    <title>Genesis - 56 - True Jesus Church Bible Study Guides</title>
    <link rel="canonical" href="https://bsg.tjc.org/tjc_bsg_lesson/genesis-56/" />
  </head>
  <body>
    <div class="bsg-section bsg-title-section">
      <div class="book-verses-wrapper bsg-lesson" title="Genesis 49:29-50:14">
        <div class="book">Gen</div>
        <div class="verses">49:29-50:14</div>
      </div>
      <h2 class="cpt-title"><span class="chap-num">56</span> The Promise Holders (1)</h2>
      <a class="toc-item title"><span class="item-label">Genesis</span></a>
    </div>
    <div class="entry-content">
      <div id="acf-lesson-meta">
        <div id="lesson-setting" class="bsg-section">
          <h3>Setting</h3>
          <p>Only setting text.</p>
        </div>
        <div id="lesson-key-verse" class="bsg-section">
          <h3>Key Verse</h3>
          <p>49:29-30</p>
        </div>
        <div id="lesson-did-you-know" class="bsg-section">
          <h3>Did You Know...?</h3>
          <ol>
            <li><b>The physicians (<a>50:2</a>):</b><span> In Hebrew, the word &ldquo;physician&rdquo; can literally be translated as &ldquo;mend,&rdquo; &ldquo;repair,&rdquo; &ldquo;heal&rdquo; or &ldquo;stitch together.&rdquo; According to historical reference, each physician was only qualified to treat a single ailment.</span><sup class="bsg-ref">[ref]</sup></li>
          </ol>
        </div>
        <div id="tjc_bsg_tags" class="bsg-section">
          <h3>Keywords/Phrases</h3>
          <p>ignored keyword only</p>
        </div>
      </div>
      <div id="lesson-general-analysis" class="bsg-section">
        <h3 class="left">General Analysis</h3>
        <ul>
          <li>
            <table>
              <tr>
                <td class="lesson-question-number">1a.</td>
                <td>
                  <p class="lesson-question">
                    How did the burial of Jacob in the cave of Machpelah, in the land of Canaan:
                    Conclude the chapter of the three patriarchs in the book of Genesis.
                    <i class="lesson-question-type fa fa-eye" title="Observation"></i>
                  </p>
                  <div class="lesson-answer blank"><a class="btn danger show-answer">Show Answer</a></div>
                  <div class="lesson-answer answer hide">
                    <div>
                      <p>The burial of Jacob in the cave of Machpelah, in the land of Canaan, concluded the chapter of the three patriarchs in the book of Genesis.</p>
                      <p>The Scriptures mentioned that the three patriarchs were all buried in the cave of Machpelah.</p>
                    </div>
                    <a href="#" class="btn info hide-answer">Hide Answer</a>
                  </div>
                </td>
              </tr>
            </table>
          </li>
          <li>
            <table>
              <tr>
                <td class="lesson-question-number">2.</td>
                <td>
                  <p class="lesson-question">
                    Which placeholder question should not be indexed?
                  </p>
                  <div class="lesson-answer blank"><a class="btn danger show-answer">Show Answer</a></div>
                  <div class="lesson-answer answer hide">
                    <div>(The answer is empty)</div>
                    <a href="#" class="btn info hide-answer">Hide Answer</a>
                  </div>
                </td>
              </tr>
            </table>
          </li>
        </ul>
      </div>
    </div>
  </body>
</html>
`;

describe("parseTjcBibleStudyGuideProfile", () => {
  const parsed = parseTjcBibleStudyGuideProfile({
    rawHtml: fixtureHtml,
    sourceFileName: "058-the-promise-holders-1.html",
    sourceFilePath: "data/raw-documents/tjc-bsg-guides/genesis/058-the-promise-holders-1.html",
    guideTitle: "Genesis",
    sourceUrl: "https://bsg.tjc.org/tjc_bsg_lesson/genesis-56/?guide_id=793",
    order: 58
  });

  it("extracts document metadata and source labels", () => {
    assert.equal(parsed.title, "The Promise Holders (1)");
    assert.equal(parsed.guideTitle, "Genesis");
    assert.equal(parsed.bibleBook, "Genesis");
    assert.equal(parsed.passageReference, "Genesis 49:29–50:14");
    assert.equal(parsed.sourceLabel, "Bible study guide, Genesis 49:29–50:14");
    assert.equal(parsed.sourceUrl, "https://bsg.tjc.org/tjc_bsg_lesson/genesis-56/?guide_id=793");
  });

  it("normalizes passage-reference punctuation and source labels", () => {
    assert.equal(normalizeBiblePassageReference("Gen 49:29-50:14", "Genesis"), "Genesis 49:29–50:14");
    assert.equal(normalizeBiblePassageReference("Act 8:26-40", "Acts"), "Acts 8:26–40");
    assert.equal(normalizeBiblePassageReference("Acts 1:1-11", "Acts"), "Acts 1:1–11");
    assert.equal(normalizeBiblePassageReference("Rom 1:18-2:11", "Romans"), "Romans 1:18–2:11");
    assert.equal(normalizeBiblePassageReference("Revelation 1:1-20", "Rev"), "Revelation 1:1–20");
    assert.equal(generateSourceLabel("Matthew 2"), "Bible study guide, Matthew 2");
    assert.equal(generateSourceLabel(null), "Bible study guide");
  });

  it("detects ignored section headings with minor punctuation differences", () => {
    assert.equal(isIgnoredBibleStudyGuideSectionHeading("Keywords / Phrases"), true);
    assert.equal(isIgnoredBibleStudyGuideSectionHeading("Key Verse:"), true);
    assert.equal(isIgnoredBibleStudyGuideSectionHeading(" setting "), true);
    assert.equal(isIgnoredBibleStudyGuideSectionHeading("Did You Know?"), false);
  });

  it("parses a factual item under Did You Know? using the parent heading", () => {
    const fact = parsed.chunks.find((chunk) => chunk.metadata.content_type === "fact");

    assert.ok(fact);
    assert.equal(fact.heading, "Did You Know?");
    assert.equal(fact.metadata.section_heading, "Did You Know?");
    assert.match(fact.chunkText, /^The physicians \(50:2\): In Hebrew/);
    assert.match(fact.chunkText, /mend/);
    assert.match(fact.chunkText, /heal/);
    assert.equal(fact.chunkText.includes("[ref]"), false);
  });

  it("parses a Q&A pair and preserves multi-paragraph answers as one chunk", () => {
    const qa = parsed.chunks.find((chunk) => chunk.metadata.content_type === "qa");

    assert.ok(qa);
    assert.equal(
      qa.heading,
      "How did the burial of Jacob in the cave of Machpelah, in the land of Canaan, conclude the chapter of the three patriarchs in the book of Genesis?"
    );
    assert.match(qa.chunkText, /The burial of Jacob/);
    assert.match(qa.chunkText, /The Scriptures mentioned/);
    assert.equal(qa.metadata.question, qa.heading);
    assert.equal(qa.metadata.answer, qa.chunkText);
  });

  it("cleans HTML entities, whitespace, and empty duplicate candidates", () => {
    assert.equal(parsed.chunks.some((chunk) => chunk.chunkText.includes("&ldquo;")), false);
    assert.equal(parsed.chunks.some((chunk) => chunk.chunkText.includes("  ")), false);
    assert.equal(new Set(parsed.chunks.map((chunk) => chunk.metadata.unit_id)).size, parsed.chunks.length);
  });

  it("stores stable identifiers and hierarchy in metadata", () => {
    const chunk = parsed.chunks[0];

    assert.equal(typeof chunk.metadata.unit_id, "string");
    assert.equal(chunk.metadata.source_label, "Bible study guide, Genesis 49:29–50:14");
    assert.equal(chunk.metadata.source_file_name, "058-the-promise-holders-1.html");
    assert.equal(chunk.metadata.document_order, 58);
    assert.equal(typeof chunk.metadata.search_text, "string");
  });

  it("does not create chunks from ignored sections", () => {
    assert.equal(parsed.chunks.some((chunk) => chunk.chunkText.includes("Only setting text")), false);
    assert.equal(parsed.chunks.some((chunk) => chunk.chunkText.includes("49:29-30")), false);
    assert.equal(parsed.chunks.some((chunk) => chunk.chunkText.includes("ignored keyword only")), false);
  });

  it("does not create Q&A chunks for empty-answer placeholders", () => {
    assert.equal(parsed.chunks.some((chunk) => chunk.heading?.includes("placeholder question")), false);
    assert.equal(parsed.chunks.some((chunk) => chunk.chunkText.includes("The answer is empty")), false);
  });

  it("keeps representative search terms in normalized chunks", () => {
    const physicians = parsed.chunks.find((chunk) => /physicians/i.test(chunk.chunkText));
    const machpelah = parsed.chunks.find((chunk) => /cave of Machpelah/i.test(`${chunk.heading} ${chunk.chunkText}`));

    assert.ok(physicians);
    assert.equal(physicians.heading, "Did You Know?");
    assert.ok(machpelah);
    assert.equal(machpelah.metadata.content_type, "qa");
  });
});
