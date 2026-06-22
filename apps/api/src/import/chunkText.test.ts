import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { chunkText } from "./chunkText.js";

describe("chunkText", () => {
  it("splits markdown by headings while preserving heading metadata", () => {
    const chunks = chunkText(`
# Baptism

Baptism is discussed in this paragraph.

It has another nearby paragraph.

## Foot Washing

Foot washing appears in John 13.
`);

    assert.equal(chunks.length, 2);
    assert.equal(chunks[0].chunkIndex, 0);
    assert.equal(chunks[0].heading, "Baptism");
    assert.equal(chunks[0].metadata.headingLevel, 1);
    assert.equal(chunks[1].chunkIndex, 1);
    assert.equal(chunks[1].heading, "Foot Washing");
    assert.equal(chunks[1].metadata.headingLevel, 2);
  });

  it("infers a plain-text heading from the first paragraph", () => {
    const chunks = chunkText(`
Foot washing in the New Testament

The Lord washed the disciples' feet and taught service.

The source context should remain readable.
`);

    assert.equal(chunks.length, 1);
    assert.equal(chunks[0].heading, "Foot washing in the New Testament");
    assert.equal(chunks[0].topic, "Foot washing in the New Testament");
    assert.equal(chunks[0].metadata.paragraphCount, 3);
  });

  it("splits very long paragraphs into bounded chunks", () => {
    const longParagraph = Array.from({ length: 900 }, (_, index) => `word${index}`).join(" ");
    const chunks = chunkText(longParagraph);

    assert.equal(chunks.length, 2);
    assert.equal(chunks[0].metadata.wordCount, 800);
    assert.equal(chunks[1].metadata.wordCount, 100);
    assert.equal(chunks[1].chunkIndex, 1);
  });
});
