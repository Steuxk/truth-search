import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseTjcSgBeliefProfile } from "./tjcSgBeliefProfile.js";

describe("parseTjcSgBeliefProfile", () => {
  it("extracts belief article content and source metadata from rendered tjc.sg HTML", () => {
    const parsed = parseTjcSgBeliefProfile({
      rawHtml: `
        <main>
          <section><nav>Home / What We Believe</nav><p>Article 08</p><h1>Sabbath Day</h1></section>
          <section>
            <p>Statement of faith</p>
            <p>The Sabbath Day is blessed and sanctified by God.</p>
            <blockquote>Genesis 2:1-3</blockquote>
          </section>
          <section><p>On video</p><iframe src="https://example.test"></iframe></section>
          <section>
            <p>Study</p>
            <article><h2>A Day of Rest</h2><p>God has set aside the last day of every week for us to rest.</p></article>
            <p>Download as PDF</p>
            <p>Previous article</p>
            <p>Jesus Christ</p>
            <p>Related publications</p>
            <p>Do not import this link text.</p>
          </section>
        </main>
      `,
      sourceFilePath: "data/raw-documents/tjc-sg-beliefs/sabbath.html",
      sourceFileName: "sabbath.html",
      sourceUrl: "https://tjc.sg/en/beliefs/sabbath"
    });

    assert.equal(parsed.title, "Sabbath Day");
    assert.equal(parsed.documentType, "belief_article");
    assert.equal(parsed.chunks.length, 1);
    assert.equal(parsed.chunks[0]?.heading, "Sabbath Day");
    assert.match(parsed.chunks[0]?.chunkText ?? "", /blessed and sanctified/);
    assert.doesNotMatch(parsed.chunks[0]?.chunkText ?? "", /# Sabbath Day/);
    assert.match(parsed.chunks[0]?.chunkText ?? "", /## Statement of faith/);
    assert.doesNotMatch(parsed.chunks[0]?.chunkText ?? "", /## Study/);
    assert.match(parsed.chunks[0]?.chunkText ?? "", /## A Day of Rest/);
    assert.doesNotMatch(parsed.chunks[0]?.chunkText ?? "", /Download as PDF/);
    assert.doesNotMatch(parsed.chunks[0]?.chunkText ?? "", /Previous article/);
    assert.doesNotMatch(parsed.chunks[0]?.chunkText ?? "", /Related publications/);
    assert.match(parsed.chunks[0]?.excerpt ?? "", /blessed and sanctified/);
    assert.doesNotMatch(parsed.chunks.map((chunk) => chunk.chunkText).join("\n"), /Do not import/);
    assert.equal(parsed.chunks[0]?.metadata.source_label, "tjc.sg - what we believe");
    assert.equal(parsed.chunks[0]?.metadata.source_url, "https://tjc.sg/en/beliefs/sabbath");
    assert.equal(parsed.chunks[0]?.metadata.section_type, "belief_article");
  });
});
