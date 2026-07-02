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
});
