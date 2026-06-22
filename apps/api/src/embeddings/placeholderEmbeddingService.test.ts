import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { EMBEDDING_DIMENSIONS } from "../db/schema.js";
import { PlaceholderEmbeddingService } from "./placeholderEmbeddingService.js";

describe("PlaceholderEmbeddingService", () => {
  it("returns deterministic normalized vectors with the configured dimensions", async () => {
    const service = new PlaceholderEmbeddingService();
    const first = await service.embedText("Foot washing and service");
    const second = await service.embedText("Foot washing and service");

    assert.equal(first.length, EMBEDDING_DIMENSIONS);
    assert.deepEqual(first, second);

    const magnitude = Math.sqrt(first.reduce((total, value) => total + value * value, 0));
    assert.ok(Math.abs(magnitude - 1) < 0.000001);
  });

  it("embeds batches in input order", async () => {
    const service = new PlaceholderEmbeddingService();
    const batch = await service.embedBatch(["baptism", "foot washing"]);

    assert.equal(batch.length, 2);
    assert.deepEqual(batch[0], await service.embedText("baptism"));
    assert.deepEqual(batch[1], await service.embedText("foot washing"));
  });

  it("returns a zero vector for text without searchable terms", async () => {
    const service = new PlaceholderEmbeddingService();
    const vector = await service.embedText("a I 1");

    assert.equal(vector.length, EMBEDDING_DIMENSIONS);
    assert.equal(vector.every((value) => value === 0), true);
  });
});
