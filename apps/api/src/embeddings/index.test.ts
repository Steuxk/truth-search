import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { createEmbeddingService } from "./index.js";
import { PlaceholderEmbeddingService } from "./placeholderEmbeddingService.js";
import { TransformersEmbeddingService } from "./transformersEmbeddingService.js";

describe("createEmbeddingService", () => {
  afterEach(() => {
    delete process.env.EMBEDDING_PROVIDER;
  });

  it("keeps the placeholder provider available", () => {
    process.env.EMBEDDING_PROVIDER = "placeholder";

    assert.equal(createEmbeddingService() instanceof PlaceholderEmbeddingService, true);
  });

  it("creates the Transformers.js provider when configured", () => {
    process.env.EMBEDDING_PROVIDER = "transformers";

    assert.equal(createEmbeddingService() instanceof TransformersEmbeddingService, true);
  });

  it("reports supported provider names for unknown providers", () => {
    process.env.EMBEDDING_PROVIDER = "missing";

    assert.throws(() => createEmbeddingService(), /Supported providers: placeholder, transformers/);
  });
});
