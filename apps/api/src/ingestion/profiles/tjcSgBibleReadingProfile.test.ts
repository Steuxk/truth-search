import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseTjcSgBibleReadingProfile } from "./tjcSgBibleReadingProfile.js";

describe("parseTjcSgBibleReadingProfile", () => {
  it("imports one source-traceable tjc.sg Bible Reading article chunk", () => {
    const parsed = parseTjcSgBibleReadingProfile({
      rawHtml: `
        <main>
          <section>
            <p>Bible Reading</p>
            <h1>Judges Chapter 1 - The Danger of Compromise</h1>
            <p>How compromise led the Israelites to spiritual downfall.</p>
            <time dateTime="2026-02-27T00:00:00.000Z">27 Feb 2026</time>
          </section>
          <section>
            <p>Contents</p>
            <ul>
              <li>A victory...then failures</li>
              <li>The danger of compromise</li>
              <li>Questions for reflection</li>
            </ul>
            <h3>A victory...then failures</h3>
            <p>Israel sought the Lord's direction and obeyed.</p>
            <h3>The danger of compromise</h3>
            <p>Incomplete obedience to God is disobedience.</p>
            <h3>Questions for reflection:</h3>
            <ol><li>Where do I practice partial obedience?</li></ol>
          </section>
          <section>
            <p>Related Topics</p>
            <p>book-Judges</p>
          </section>
          <section>
            <p>← Back to Publications Share Copy link WhatsApp Email</p>
          </section>
          <section>
            <p>Keep reading</p>
            <h2>Another article</h2>
          </section>
          <section><h1>Who We Are</h1><p>Do not import footer text.</p></section>
        </main>
      `,
      sourceFilePath: "data/raw-documents/tjc-sg-bible-readings/judges-chapter-1.html",
      sourceFileName: "judges-chapter-1.html",
      sourceUrl: "https://tjc.sg/en/read/judges-chapter-1"
    });

    assert.equal(parsed.title, "Judges Chapter 1 - The Danger of Compromise");
    assert.equal(parsed.documentType, "bible_reading_article");
    assert.equal(parsed.date, "2026-02-27");
    assert.equal(parsed.chunks.length, 1);
    assert.equal(parsed.chunks[0]?.heading, "Judges Chapter 1 - The Danger of Compromise");
    assert.match(parsed.chunks[0]?.chunkText ?? "", /^# How compromise led the Israelites to spiritual downfall\./);
    assert.match(parsed.chunks[0]?.chunkText ?? "", /### A victory/);
    assert.match(parsed.chunks[0]?.chunkText ?? "", /### The danger of compromise/);
    assert.match(parsed.chunks[0]?.chunkText ?? "", /### Questions for reflection:/);
    assert.doesNotMatch(parsed.chunks[0]?.chunkText ?? "", /^-\s+A victory/m);
    assert.doesNotMatch(parsed.chunks[0]?.chunkText ?? "", /^-\s+The danger/m);
    assert.doesNotMatch(parsed.chunks[0]?.chunkText ?? "", /^-\s+Questions for reflection$/m);
    assert.doesNotMatch(parsed.chunks[0]?.chunkText ?? "", /# Judges Chapter 1/);
    assert.doesNotMatch(parsed.chunks[0]?.chunkText ?? "", /Related Topics/);
    assert.doesNotMatch(parsed.chunks[0]?.chunkText ?? "", /Back to Publications/);
    assert.doesNotMatch(parsed.chunks[0]?.chunkText ?? "", /Copy link/);
    assert.doesNotMatch(parsed.chunks[0]?.chunkText ?? "", /WhatsApp/);
    assert.doesNotMatch(parsed.chunks[0]?.chunkText ?? "", /Keep reading/);
    assert.doesNotMatch(parsed.chunks[0]?.chunkText ?? "", /Who We Are/);
    assert.equal(parsed.chunks[0]?.metadata.profile, "tjc_sg_bible_reading");
    assert.equal(parsed.chunks[0]?.metadata.source_line, "Bible reading, tjc.sg");
    assert.equal(parsed.chunks[0]?.metadata.source_url, "https://tjc.sg/en/read/judges-chapter-1");
    assert.equal(parsed.chunks[0]?.metadata.bible_book, "Judges");
    assert.equal(parsed.chunks[0]?.metadata.passage_start_chapter, 1);
  });

  it("records merged chapter ranges from tjc.sg Bible Reading articles", () => {
    const parsed = parseTjcSgBibleReadingProfile({
      rawHtml: `
        <main>
          <section>
            <p>Bible Reading</p>
            <h1>Ezekiel Chapters 40-41 - The Temple Vision</h1>
            <p>A vision of restoration and worship.</p>
          </section>
          <section>
            <p>The prophet sees the temple.</p>
          </section>
        </main>
      `,
      sourceFilePath: "data/raw-documents/tjc-sg-bible-readings/ezekiel-chapters-40-41.html",
      sourceFileName: "ezekiel-chapters-40-41.html",
      sourceUrl: "https://tjc.sg/en/read/ezekiel-chapters-40-41"
    });

    assert.equal(parsed.chunks[0]?.metadata.bible_book, "Ezekiel");
    assert.equal(parsed.chunks[0]?.metadata.passage_reference, "Ezekiel 40-41");
    assert.equal(parsed.chunks[0]?.metadata.passage_start_chapter, 40);
    assert.equal(parsed.chunks[0]?.metadata.passage_end_chapter, 41);
    assert.equal(parsed.chunks[0]?.topic, "Ezekiel 40-41");
  });

  it("ignores literal null descriptions and keeps body headings below the intro heading", () => {
    const parsed = parseTjcSgBibleReadingProfile({
      rawHtml: `
        <html>
          <head><meta name="description" content="null" /></head>
          <body>
            <main>
              <section><h1>Ezekiel Chapter 45 - When God wants to dwell among His people…</h1></section>
              <p>By Isaac · 13 Sep 2024 · 3 min read</p>
              <article>
                <h1>1. God wants a bigger district</h1>
                <p>The body heading should not become the article intro heading.</p>
              </article>
            </main>
          </body>
        </html>
      `,
      sourceFilePath: "data/raw-documents/tjc-sg-bible-readings/ezekiel-chapter-45.html",
      sourceFileName: "ezekiel-chapter-45.html",
      sourceUrl: "https://tjc.sg/en/read/ezekiel-chapter-45"
    });

    assert.doesNotMatch(parsed.chunks[0]?.chunkText ?? "", /^# null/m);
    assert.doesNotMatch(parsed.chunks[0]?.chunkText ?? "", /^# By Isaac/m);
    assert.match(parsed.chunks[0]?.chunkText ?? "", /^### 1\. God wants a bigger district/m);
  });

  it("keeps Chinese source text and stores optional AI translation separately", () => {
    const parsed = parseTjcSgBibleReadingProfile({
      rawHtml: `
        <main>
          <section>
            <h1>以西结书第二章: 蒙召, 使命, 勇氣, 信息</h1>
            <p>我們在神面前靠自己的力量是站不起来的。</p>
          </section>
          <article>
            <h2>先知的蒙召</h2>
            <p>神的话临到先知，使他能站立。</p>
          </article>
        </main>
      `,
      sourceFilePath: "data/raw-documents/tjc-sg-bible-readings/ezekiel-chapter-2.html",
      sourceFileName: "ezekiel-chapter-2.html",
      sourceUrl: "https://tjc.sg/en/read/Ezekiel-chapter-2",
      aiTranslationText: "# The Prophet's Calling\n\nGod's word came to the prophet and enabled him to stand."
    });

    assert.match(parsed.chunks[0]?.chunkText ?? "", /我們在神面前/);
    assert.doesNotMatch(parsed.chunks[0]?.chunkText ?? "", /The Prophet's Calling/);
    assert.equal(parsed.chunks[0]?.metadata.source_language, "zh");
    assert.equal(parsed.chunks[0]?.metadata.ai_translation_label, undefined);
    assert.equal(parsed.chunks[0]?.metadata.ai_translation_text, undefined);
    assert.equal(parsed.chunks[0]?.aiTranslationHeading, "The Prophet's Calling");
    assert.equal(parsed.chunks[0]?.aiTranslationText, "God's word came to the prophet and enabled him to stand.");
    assert.equal(parsed.chunks[0]?.aiTranslationLanguage, "en");
  });
});
