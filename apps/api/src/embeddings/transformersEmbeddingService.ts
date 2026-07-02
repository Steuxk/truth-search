import { fileURLToPath } from "node:url";
import { dirname, isAbsolute, resolve } from "node:path";
import { EMBEDDING_DIMENSIONS } from "../db/schema.js";
import type { EmbeddingService } from "./EmbeddingService.js";

const DEFAULT_TRANSFORMERS_MODEL = "Xenova/all-MiniLM-L6-v2";
const DEFAULT_TRANSFORMERS_DTYPE = "q8";
const REPOSITORY_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const DEFAULT_TRANSFORMERS_CACHE_DIR = resolve(REPOSITORY_ROOT, ".cache/transformers");
const SUPPORTED_DEVICES = new Set(["auto", "gpu", "cpu", "wasm", "webgpu", "cuda", "dml", "coreml"]);
const SUPPORTED_DTYPES = new Set(["auto", "fp32", "fp16", "q8", "int8", "uint8", "q4", "bnb4", "q4f16"]);

type TransformersDevice = "auto" | "gpu" | "cpu" | "wasm" | "webgpu" | "cuda" | "dml" | "coreml";
type TransformersDtype = "auto" | "fp32" | "fp16" | "q8" | "int8" | "uint8" | "q4" | "bnb4" | "q4f16";
type PipelineFactory = typeof import("@huggingface/transformers").pipeline;
type TransformersEnv = typeof import("@huggingface/transformers").env;
type TransformersModule = {
  pipeline: PipelineFactory;
  env: TransformersEnv;
};
type FeatureExtractor = (texts: string | string[], options?: { pooling?: "mean"; normalize?: boolean }) => Promise<TensorLike>;
type PipelineDevice = TransformersDevice;
type TensorLike = {
  data?: ArrayLike<number>;
  dims?: number[];
  tolist?: () => unknown;
};

const pipelineCache = new Map<string, Promise<FeatureExtractor>>();

export class TransformersEmbeddingService implements EmbeddingService {
  providerName = "transformers";
  dimensions = EMBEDDING_DIMENSIONS;

  private readonly model: string;
  private readonly cacheDir: string;
  private readonly device: TransformersDevice;
  private readonly dtype: TransformersDtype;
  private readonly loadTransformersModule: () => Promise<TransformersModule>;

  constructor(
    options: {
      model?: string;
      cacheDir?: string;
      device?: string;
      dtype?: string;
      loadTransformersModule?: () => Promise<TransformersModule>;
    } = {}
  ) {
    this.model = options.model ?? process.env.EMBEDDING_MODEL ?? DEFAULT_TRANSFORMERS_MODEL;
    this.cacheDir = resolveCacheDir(options.cacheDir ?? process.env.TRANSFORMERS_CACHE_DIR);
    this.device = parseDevice(options.device ?? process.env.EMBEDDING_DEVICE ?? "auto");
    this.dtype = parseDtype(options.dtype ?? process.env.EMBEDDING_DTYPE ?? DEFAULT_TRANSFORMERS_DTYPE);
    this.loadTransformersModule = options.loadTransformersModule ?? loadTransformersModule;
  }

  async embedText(text: string): Promise<number[]> {
    const [embedding] = await this.embedBatch([text]);
    return embedding;
  }

  async embedBatch(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) {
      return [];
    }

    const extractor = await this.getExtractor();
    const output = await extractor(texts, { pooling: "mean", normalize: true });
    return tensorToEmbeddingBatch(output, this.dimensions);
  }

  private async getExtractor() {
    const transformers = await this.loadTransformersModule();
    const cacheKey = `${this.model}|${this.cacheDir}|${this.device}|${this.dtype}`;

    if (!pipelineCache.has(cacheKey)) {
      pipelineCache.set(cacheKey, this.loadExtractor(transformers, this.device));
    }

    return pipelineCache.get(cacheKey)!;
  }

  private async loadExtractor(transformers: TransformersModule, device: PipelineDevice) {
    configureTransformersCache(transformers.env, this.cacheDir);

    try {
      const extractor = await transformers.pipeline("feature-extraction", this.model, {
        cache_dir: this.cacheDir,
        device,
        dtype: this.dtype
      });
      return extractor as FeatureExtractor;
    } catch (error) {
      if (this.device === "auto") {
        const extractor = await transformers.pipeline("feature-extraction", this.model, {
          cache_dir: this.cacheDir,
          device: "cpu",
          dtype: this.dtype
        });
        return extractor as FeatureExtractor;
      }

      throw new Error(
        `Failed to load Transformers.js embedding model "${this.model}" on ${device}. ` +
          `Set EMBEDDING_DEVICE=cpu for the safest local path. ${getErrorMessage(error)}`
      );
    }
  }
}

export function tensorToEmbeddingBatch(output: TensorLike, dimensions = EMBEDDING_DIMENSIONS): number[][] {
  if (output.data && output.dims) {
    return tensorDataToEmbeddingBatch(output.data, output.dims, dimensions);
  }

  if (output.tolist) {
    return nestedArrayToEmbeddingBatch(output.tolist(), dimensions);
  }

  throw new Error("Transformers.js embedding output did not include tensor data.");
}

function tensorDataToEmbeddingBatch(data: ArrayLike<number>, dims: number[], dimensions: number) {
  if (dims.length === 1 && dims[0] === dimensions) {
    return [embeddingFromArray(data, dimensions)];
  }

  if (dims.length === 2 && dims[1] === dimensions) {
    const batchSize = dims[0];
    const embeddings: number[][] = [];

    for (let batchIndex = 0; batchIndex < batchSize; batchIndex += 1) {
      const start = batchIndex * dimensions;
      const end = start + dimensions;
      embeddings.push(embeddingFromArray(Array.prototype.slice.call(data, start, end), dimensions));
    }

    return embeddings;
  }

  throw new Error(`Transformers.js returned tensor dimensions [${dims.join(", ")}], expected [batch, ${dimensions}].`);
}

function nestedArrayToEmbeddingBatch(value: unknown, dimensions: number): number[][] {
  if (!Array.isArray(value)) {
    throw new Error("Transformers.js embedding output was not an array.");
  }

  if (value.length === dimensions && value.every((item) => typeof item === "number")) {
    return [embeddingFromArray(value, dimensions)];
  }

  return value.map((item) => {
    if (!Array.isArray(item)) {
      throw new Error("Transformers.js batch embedding output included a non-array item.");
    }

    return embeddingFromArray(item, dimensions);
  });
}

function embeddingFromArray(values: ArrayLike<number>, dimensions: number) {
  const embedding = Array.from(values, (value) => Number(value));

  if (embedding.length !== dimensions) {
    throw new Error(`Transformers.js returned ${embedding.length} dimensions, expected ${dimensions}.`);
  }

  if (embedding.some((value) => !Number.isFinite(value))) {
    throw new Error("Transformers.js returned a non-finite embedding value.");
  }

  return embedding;
}

function parseDevice(value: string): TransformersDevice {
  const normalizedValue = value.toLowerCase();

  if (SUPPORTED_DEVICES.has(normalizedValue)) {
    return normalizedValue as TransformersDevice;
  }

  throw new Error(`Unsupported EMBEDDING_DEVICE "${value}". Supported devices: ${[...SUPPORTED_DEVICES].join(", ")}.`);
}

function parseDtype(value: string): TransformersDtype {
  const normalizedValue = value.toLowerCase();

  if (SUPPORTED_DTYPES.has(normalizedValue)) {
    return normalizedValue as TransformersDtype;
  }

  throw new Error(`Unsupported EMBEDDING_DTYPE "${value}". Supported dtypes: ${[...SUPPORTED_DTYPES].join(", ")}.`);
}

function resolveCacheDir(cacheDir: string | undefined) {
  if (!cacheDir) {
    return DEFAULT_TRANSFORMERS_CACHE_DIR;
  }

  return isAbsolute(cacheDir) ? cacheDir : resolve(REPOSITORY_ROOT, cacheDir);
}

function configureTransformersCache(env: TransformersEnv, cacheDir: string) {
  env.useFS = true;
  env.useFSCache = true;
  env.cacheDir = cacheDir;
}

async function loadTransformersModule() {
  return import("@huggingface/transformers");
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}
