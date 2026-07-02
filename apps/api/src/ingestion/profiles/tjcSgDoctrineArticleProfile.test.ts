import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseTjcSgDoctrineArticleProfile } from "./tjcSgDoctrineArticleProfile.js";

describe("parseTjcSgDoctrineArticleProfile", () => {
  it("imports one source-traceable tjc.sg Doctrine article chunk", () => {
    const parsed = parseTjcSgDoctrineArticleProfile({
      rawHtml: `
        <main>
          <section>
            <p>Doctrine</p>
            <h1>Should Infants Be Baptised?</h1>
            <p>The Bible reveals that baptism is for the remission of sins.</p>
            <p>Anonymous · 20 Apr 2026 · 3 min read</p>
            <time dateTime="2026-04-20T00:00:00.000Z">20 Apr 2026</time>
          </section>
          <section>
            <p>Contents</p>
            <ul>
              <li>Original Sin</li>
              <li>Infant Baptism</li>
            </ul>
            <h2>Original Sin</h2>
            <p>All people need the saving grace of the Lord.</p>
            <h2>Infant Baptism</h2>
            <p>Infants should receive the grace of baptism.</p>
          </section>
          <section>
            <p>Related Topics</p>
            <p>doctrine-Baptism</p>
          </section>
          <section>
            <p>← Back to Publications Share Copy link WhatsApp Email</p>
          </section>
          <section>
            <p>Keep reading</p>
            <h2>Another article</h2>
          </section>
        </main>
      `,
      sourceFilePath: "data/raw-documents/tjc-sg-doctrine-articles/should-infants-be-baptised.html",
      sourceFileName: "should-infants-be-baptised.html",
      sourceUrl: "https://tjc.sg/en/read/should-infants-be-baptised"
    });

    assert.equal(parsed.title, "Should Infants Be Baptised?");
    assert.equal(parsed.documentType, "doctrine_article");
    assert.equal(parsed.date, "2026-04-20");
    assert.equal(parsed.chunks.length, 1);
    assert.equal(parsed.chunks[0]?.heading, "Should Infants Be Baptised?");
    assert.match(parsed.chunks[0]?.chunkText ?? "", /^# The Bible reveals that baptism is for the remission of sins\./);
    assert.match(parsed.chunks[0]?.chunkText ?? "", /### Original Sin/);
    assert.match(parsed.chunks[0]?.chunkText ?? "", /### Infant Baptism/);
    assert.doesNotMatch(parsed.chunks[0]?.chunkText ?? "", /^-\s+Original Sin/m);
    assert.doesNotMatch(parsed.chunks[0]?.chunkText ?? "", /Anonymous/);
    assert.doesNotMatch(parsed.chunks[0]?.chunkText ?? "", /Related Topics/);
    assert.doesNotMatch(parsed.chunks[0]?.chunkText ?? "", /Back to Publications/);
    assert.doesNotMatch(parsed.chunks[0]?.chunkText ?? "", /Keep reading/);
    assert.equal(parsed.chunks[0]?.metadata.profile, "tjc_sg_doctrine_article");
    assert.equal(parsed.chunks[0]?.metadata.source_line, "Doctrine, tjc.sg");
    assert.equal(parsed.chunks[0]?.metadata.source_url, "https://tjc.sg/en/read/should-infants-be-baptised");
    assert.equal(parsed.chunks[0]?.metadata.section_type, "doctrine_article");
  });
});
