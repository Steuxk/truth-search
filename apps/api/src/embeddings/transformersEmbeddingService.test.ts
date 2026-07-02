import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { EMBEDDING_DIMENSIONS } from "../db/schema.js";
import { TransformersEmbeddingService, tensorToEmbeddingBatch } from "./transformersEmbeddingService.js";

describe("tensorToEmbeddingBatch", () => {
  it("converts flat batch tensor data into plain number arrays", () => {
    const output = {
      data: new Float32Array([...makeEmbedding(0.1), ...makeEmbedding(0.2)]),
      dims: [2, EMBEDDING_DIMENSIONS]
    };

    const embeddings = tensorToEmbeddingBatch(output);

    assert.equal(embeddings.length, 2);
    assert.equal(embeddings[0].length, EMBEDDING_DIMENSIONS);
    assert.ok(Math.abs(embeddings[1][0] - 0.2) < 0.000001);
  });

  it("rejects embeddings with the wrong dimensionality", () => {
    assert.throws(() => tensorToEmbeddingBatch({ data: new Float32Array([1, 2, 3]), dims: [1, 3] }), /expected/);
  });
});

describe("TransformersEmbeddingService", () => {
  it("uses CPU directly when configured", async () => {
    const requestedDevices: string[] = [];
    const requestedDtypes: string[] = [];
    const service = new TransformersEmbeddingService({
      model: "test-model-cpu",
      cacheDir: ".cache/test-cpu",
      device: "cpu",
      dtype: "q8",
      loadTransformersModule: async () => createMockTransformersModule(requestedDevices, requestedDtypes)
    });

    const embeddings = await service.embedBatch(["baptism", "foot washing"]);

    assert.deepEqual(requestedDevices, ["cpu"]);
    assert.deepEqual(requestedDtypes, ["q8"]);
    assert.equal(embeddings.length, 2);
    assert.equal(embeddings[0].length, EMBEDDING_DIMENSIONS);
  });

  it("lets Transformers.js auto-select GPU-capable providers and falls back to CPU if auto fails", async () => {
    const requestedDevices: string[] = [];
    const requestedDtypes: string[] = [];
    const service = new TransformersEmbeddingService({
      model: "test-model-auto",
      cacheDir: ".cache/test-auto",
      device: "auto",
      dtype: "q8",
      loadTransformersModule: async () => createMockTransformersModule(requestedDevices, requestedDtypes, { failAuto: true })
    });

    const [embedding] = await service.embedBatch(["grace"]);

    assert.deepEqual(requestedDevices, ["auto", "cpu"]);
    assert.deepEqual(requestedDtypes, ["q8", "q8"]);
    assert.equal(embedding.length, EMBEDDING_DIMENSIONS);
  });
});

function createMockTransformersModule(
  requestedDevices: string[],
  requestedDtypes: string[],
  options: { failAuto?: boolean } = {}
) {
  return {
    env: {},
    pipeline: async (_task: string, _model: string, pipelineOptions: { device: string; dtype: string }) => {
      requestedDevices.push(pipelineOptions.device);
      requestedDtypes.push(pipelineOptions.dtype);

      if (pipelineOptions.device === "auto" && options.failAuto) {
        throw new Error("Auto device unavailable in test");
      }

      return async (texts: string | string[]) => {
        const batchSize = Array.isArray(texts) ? texts.length : 1;
        return {
          data: new Float32Array(Array.from({ length: batchSize }, (_unused, index) => makeEmbedding(index + 1)).flat()),
          dims: [batchSize, EMBEDDING_DIMENSIONS]
        };
      };
    }
  } as never;
}

function makeEmbedding(value: number) {
  return Array.from({ length: EMBEDDING_DIMENSIONS }, () => value);
}
