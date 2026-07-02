import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  generateSourceLabel,
  isIgnoredBibleStudyGuideSectionHeading,
  mergeBibleBookIntroductions,
  mergeBibleStudyGuideTopics,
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
    assert.equal(normalizeBiblePassageReference("1Co 1:1-17", "1 Corinthians"), "1 Corinthians 1:1–17");
    assert.equal(normalizeBiblePassageReference("2Co 1:1-11", "2 Corinthians"), "2 Corinthians 1:1–11");
    assert.equal(normalizeBiblePassageReference("Gal 1:1-10", "Galatians"), "Galatians 1:1–10");
    assert.equal(normalizeBiblePassageReference("Gal1:1-10", "Galatians"), "Galatians 1:1–10");
    assert.equal(normalizeBiblePassageReference("Galatians Galatians1:1-10", "Galatians"), "Galatians 1:1–10");
    assert.equal(normalizeBiblePassageReference("Act 8:26-40", "Acts"), "Acts 8:26–40");
    assert.equal(normalizeBiblePassageReference("Acts 1:1-11", "Acts"), "Acts 1:1–11");
    assert.equal(normalizeBiblePassageReference("Rom 1:18-2:11", "Romans"), "Romans 1:18–2:11");
    assert.equal(normalizeBiblePassageReference("Mat 1:1-25", "Matthew"), "Matthew 1:1–25");
    assert.equal(normalizeBiblePassageReference("Mak 1:1-13", "Mark"), "Mark 1:1–13");
    assert.equal(normalizeBiblePassageReference("Jhn 1:1-18", "John"), "John 1:1–18");
    assert.equal(normalizeBiblePassageReference("Luk 1:1-56", "Luke"), "Luke 1:1–56");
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

  it("extracts book introduction fields and preserves paragraph/list boundaries", () => {
    const parsedIntro = parseTjcBibleStudyGuideProfile({
      rawHtml: `
        <html>
          <head><link rel="canonical" href="https://bsg.tjc.org/tjc_bsg_guide/romans/" /></head>
          <body>
            <div class="book">Rom</div>
            <div class="entry-content">
              <h3>Author</h3>
              <p>Paul, a servant of Jesus Christ.</p>
              <h3>Recipients:</h3>
              <p>The believers in Rome.</p>
              <h3>Date</h3>
              <p>About A.D. 57.</p>
              <h3>Purpose</h3>
              <p>To explain the gospel of righteousness by faith.</p>
              <h3>Unique Characteristics</h3>
              <ul>
                <li>It is the most systematic presentation of the gospel.</li>
                <li>It explains God's righteousness in Christ.</li>
              </ul>
              <h3>Central Verse</h3>
              <p>The just shall live by faith.</p>
              <h3>Survey</h3>
              <p>First paragraph.</p>
              <p>Second paragraph.</p>
              <h3>General Analysis</h3>
              <p>This should not become part of the survey.</p>
            </div>
          </body>
        </html>
      `,
      sourceFileName: "001-introduction.html",
      sourceFilePath: "data/raw-documents/tjc-bsg-guides/romans/001-introduction.html",
      guideTitle: "Romans",
      sourceUrl: null,
      order: 1
    });

    assert.equal(parsedIntro.bookIntroduction?.bibleBook, "Romans");
    assert.equal(parsedIntro.bookIntroduction?.author, "Paul, a servant of Jesus Christ.");
    assert.equal(parsedIntro.bookIntroduction?.recipients, "The believers in Rome.");
    assert.equal(parsedIntro.bookIntroduction?.date, "About A.D. 57.");
    assert.equal(parsedIntro.bookIntroduction?.purpose, "To explain the gospel of righteousness by faith.");
    assert.match(parsedIntro.bookIntroduction?.uniqueCharacteristics ?? "", /most systematic/);
    assert.match(parsedIntro.bookIntroduction?.uniqueCharacteristics ?? "", /God's righteousness/);
    assert.equal(parsedIntro.bookIntroduction?.centralVerse, "The just shall live by faith.");
    assert.equal(parsedIntro.bookIntroduction?.survey, "First paragraph.\n\nSecond paragraph.");
    assert.equal(parsedIntro.bookIntroduction?.survey?.includes("General Analysis"), false);
  });

  it("extracts introduction content from bold labels and ignores empty sections", () => {
    const parsedIntro = parseTjcBibleStudyGuideProfile({
      rawHtml: `
        <html>
          <body>
            <div class="entry-content">
              <p><b>Author</b> John</p>
              <p><strong>Purpose:</strong> To testify concerning Jesus Christ.</p>
              <h3>Recipients</h3>
              <p>   </p>
            </div>
          </body>
        </html>
      `,
      sourceFileName: "revelation.html",
      sourceFilePath: "data/raw-documents/tjc-bsg-guides/revelation/revelation.html",
      guideTitle: "Revelation",
      sourceUrl: "https://bsg.tjc.org/tjc_bsg_guide/revelation/",
      order: 1
    });

    assert.equal(parsedIntro.bookIntroduction?.author, "John");
    assert.equal(parsedIntro.bookIntroduction?.purpose, "To testify concerning Jesus Christ.");
    assert.equal(parsedIntro.bookIntroduction?.recipients, null);
    assert.equal(parsedIntro.bookIntroduction?.sourceLabel, "Bible study guide, Revelation");
  });

  it("extracts introduction content from guide metadata section ids", () => {
    const parsedIntro = parseTjcBibleStudyGuideProfile({
      rawHtml: `
        <html>
          <body>
            <div class="book-verses-wrapper bsg-guide" title="Philippians"></div>
            <div class="entry-content">
              <div id="author" class="bsg-section">
                <h3>Author</h3>
                <p>The apostle Paul.</p>
              </div>
              <div id="recipient" class="bsg-section">
                <h3>Recipient</h3>
                <p>Believers in Philippi.</p>
              </div>
              <div id="purpose" class="bsg-section">
                <h3>Purpose/Occasion</h3>
                <p>To thank them for their gift and exhort them to rejoice.</p>
              </div>
              <div id="central_verse" class="bsg-section">
                <h3>Central Verse</h3>
                <p>Rejoice in the Lord always.</p>
              </div>
              <div id="themes" class="bsg-section">
                <h3>Themes</h3>
                <p>This should not become part of the central verse.</p>
              </div>
            </div>
          </body>
        </html>
      `,
      sourceFileName: "003-joy-in-christ.html",
      sourceFilePath: "data/raw-documents/tjc-bsg-guides/philippians/003-joy-in-christ.html",
      guideTitle: "Philippians",
      sourceUrl: "https://bsg.tjc.org/tjc_bsg_guide/philippians/?type=intro",
      order: 3
    });

    assert.equal(parsedIntro.bookIntroduction?.bibleBook, "Philippians");
    assert.equal(parsedIntro.bookIntroduction?.author, "The apostle Paul.");
    assert.equal(parsedIntro.bookIntroduction?.recipients, "Believers in Philippi.");
    assert.equal(parsedIntro.bookIntroduction?.purpose, "To thank them for their gift and exhort them to rejoice.");
    assert.equal(parsedIntro.bookIntroduction?.centralVerse, "Rejoice in the Lord always.");
  });

  it("deduplicates book introductions and merges missing fields safely", () => {
    const merged = mergeBibleBookIntroductions([
      {
        bibleBook: "Romans",
        author: "Paul",
        recipients: null,
        date: null,
        purpose: "Purpose text.",
        setting: null,
        uniqueCharacteristics: null,
        centralVerse: null,
        survey: null,
        sourceLabel: "Bible study guide, Romans",
        sourceFileName: "romans-a.html",
        sourceUrl: null
      },
      {
        bibleBook: "Romans",
        author: "Paul",
        recipients: "Believers in Rome.",
        date: "About A.D. 57.",
        purpose: null,
        setting: null,
        uniqueCharacteristics: null,
        centralVerse: null,
        survey: null,
        sourceLabel: "Bible study guide, Romans",
        sourceFileName: "romans-b.html",
        sourceUrl: null
      }
    ]);

    assert.equal(merged.length, 1);
    assert.equal(merged[0].author, "Paul");
    assert.equal(merged[0].recipients, "Believers in Rome.");
    assert.equal(merged[0].date, "About A.D. 57.");
    assert.equal(merged[0].purpose, "Purpose text.");
  });

  it("extracts and deduplicates Bible Study Guide table-of-contents topics", () => {
    const parsedTopics = parseTjcBibleStudyGuideProfile({
      rawHtml: `
        <html>
          <body>
            <div class="book">Rom</div>
            <div class="bsg-section bsg-guide-toc">
              <h3>Contents</h3>
              <ul>
                <li>
                  <span class="toc-chapter">1</span>
                  <a class="toc-item" href="https://bsg.tjc.org/tjc_bsg_guide/romans/?type=intro">Introduction</a>
                </li>
                <li>
                  <span class="toc-chapter">2</span>
                  <a class="toc-item" href="/tjc_bsg_lesson/romans-2/?guide_id=636">Paul and the Gospel</a>
                  <span class="bsg-lesson-verses right">( 1:1-17 )</span>
                </li>
                <li>
                  <span class="toc-chapter">3</span>
                  <a class="toc-item" href="https://bsg.tjc.org/tjc_bsg_lesson/romans-3/?guide_id=636">God’s Wrath and Judgment</a>
                  <span class="bsg-lesson-verses right">(1:18—2:11)</span>
                </li>
                <li>
                  <span class="toc-chapter">4</span>
                  <a class="toc-item" href="https://bsg.tjc.org/tjc_bsg_lesson/romans-4/?guide_id=636">Faith in Christ</a>
                  <span class="bsg-lesson-verses right">(3)</span>
                </li>
                <li>
                  <span class="toc-chapter">5</span>
                  <a class="no-link">Abounding Grace of Jesus Christ</a>
                  <span class="bsg-lesson-verses right">(5:1–21)</span>
                </li>
                <li>
                  <span class="toc-chapter">5</span>
                  <a class="toc-item" href="https://bsg.tjc.org/tjc_bsg_lesson/romans-9/?guide_id=636">Abounding Grace of Jesus Christ</a>
                  <span class="bsg-lesson-verses right">(5:1-21)</span>
                </li>
              </ul>
            </div>
            <div class="bsg-nav"></div>
          </body>
        </html>
      `,
      sourceFileName: "004-paul-and-the-gospel.html",
      sourceFilePath: "data/raw-documents/tjc-bsg-guides/romans/004-paul-and-the-gospel.html",
      guideTitle: "Romans",
      sourceUrl: "https://bsg.tjc.org/tjc_bsg_lesson/romans-9/?guide_id=636",
      order: 4
    });

    assert.equal(parsedTopics.guideTopics.length, 4);
    assert.equal(parsedTopics.guideTopics[0].topicTitle, "Paul and the Gospel");
    assert.equal(parsedTopics.guideTopics[0].passageLabel, "Romans 1:1–17");
    assert.equal(parsedTopics.guideTopics[0].sourceUrl, "https://bsg.tjc.org/tjc_bsg_lesson/romans-2/?guide_id=636");
    assert.equal(parsedTopics.guideTopics[1].topicTitle, "God’s Wrath and Judgment");
    assert.equal(parsedTopics.guideTopics[1].passageLabel, "Romans 1:18–2:11");
    assert.equal(parsedTopics.guideTopics[2].passageLabel, "Romans 3");
    assert.equal(parsedTopics.guideTopics[3].topicTitle, "Abounding Grace of Jesus Christ");
    assert.equal(parsedTopics.guideTopics[3].passageLabel, "Romans 5:1–21");
    assert.equal(parsedTopics.guideTopics[3].sourceUrl, "https://bsg.tjc.org/tjc_bsg_lesson/romans-9/?guide_id=636");
  });

  it("uses each TOC lesson URL to infer books in combined Bible Study Guides", () => {
    const parsedTopics = parseTjcBibleStudyGuideProfile({
      rawHtml: `
        <html>
          <body>
            <div class="book">1 Jn</div>
            <div class="bsg-section bsg-guide-toc">
              <ul>
                <li>
                  <span class="toc-chapter">1</span>
                  <a class="toc-item" href="https://bsg.tjc.org/tjc_bsg_lesson/1-john-2/?guide_id=481">Fellowship through the Word of Life</a>
                  <span class="bsg-lesson-verses right">(1:1-4)</span>
                </li>
                <li>
                  <span class="toc-chapter">2</span>
                  <a class="toc-item" href="https://bsg.tjc.org/tjc_bsg_lesson/2-john-1/?guide_id=481">Truth and the Believer</a>
                  <span class="bsg-lesson-verses right">(1:1-13)</span>
                </li>
                <li>
                  <span class="toc-chapter">3</span>
                  <a class="toc-item" href="https://bsg.tjc.org/tjc_bsg_lesson/3-john-1/?guide_id=481">Fellow Workers for the Truth</a>
                  <span class="bsg-lesson-verses right">(1:1-15)</span>
                </li>
              </ul>
            </div>
            <div class="bsg-nav"></div>
          </body>
        </html>
      `,
      sourceFileName: "003-fellowship-with-god.html",
      sourceFilePath: "data/raw-documents/tjc-bsg-guides/1-2-3-john/003-fellowship-with-god.html",
      guideTitle: "1, 2, 3 John",
      sourceUrl: "https://bsg.tjc.org/tjc_bsg_guide/1-2-3-john/?type=intro",
      order: 3
    });

    assert.deepEqual(
      parsedTopics.guideTopics.map((topic) => [topic.bibleBook, topic.passageLabel]),
      [
        ["1 John", "1 John 1:1–4"],
        ["2 John", "2 John 1:1–13"],
        ["3 John", "3 John 1:1–15"]
      ]
    );
  });

  it("merges repeated guide-topic entries while preserving canonical order", () => {
    const merged = mergeBibleStudyGuideTopics([
      {
        id: "romans-grace",
        bibleBook: "Romans",
        topicTitle: "Abounding Grace of Jesus Christ",
        passageStartChapter: 5,
        passageStartVerse: 1,
        passageEndChapter: 5,
        passageEndVerse: 21,
        passageLabel: "Romans 5:1–21",
        sourceUrl: null,
        sourceFileName: "current.html",
        sourceLabel: "Bible study guide, Romans 5:1–21",
        orderIndex: 5
      },
      {
        id: "romans-paul",
        bibleBook: "Romans",
        topicTitle: "Paul and the Gospel",
        passageStartChapter: 1,
        passageStartVerse: 1,
        passageEndChapter: 1,
        passageEndVerse: 17,
        passageLabel: "Romans 1:1–17",
        sourceUrl: "https://bsg.tjc.org/tjc_bsg_lesson/romans-2/?guide_id=636",
        sourceFileName: "toc.html",
        sourceLabel: "Bible study guide, Romans 1:1–17",
        orderIndex: 2
      },
      {
        id: "romans-grace",
        bibleBook: "Romans",
        topicTitle: "Abounding Grace of Jesus Christ",
        passageStartChapter: 5,
        passageStartVerse: 1,
        passageEndChapter: 5,
        passageEndVerse: 21,
        passageLabel: "Romans 5:1–21",
        sourceUrl: "https://bsg.tjc.org/tjc_bsg_lesson/romans-9/?guide_id=636",
        sourceFileName: "toc.html",
        sourceLabel: "Bible study guide, Romans 5:1–21",
        orderIndex: 5
      }
    ]);

    assert.equal(merged.length, 2);
    assert.equal(merged[0].topicTitle, "Paul and the Gospel");
    assert.equal(merged[1].topicTitle, "Abounding Grace of Jesus Christ");
    assert.equal(merged[1].sourceUrl, "https://bsg.tjc.org/tjc_bsg_lesson/romans-9/?guide_id=636");
  });
});
