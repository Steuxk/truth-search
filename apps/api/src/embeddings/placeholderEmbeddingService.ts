import { createHash } from "node:crypto";
import { EMBEDDING_DIMENSIONS } from "../db/schema.js";
import type { EmbeddingService } from "./EmbeddingService.js";

export class PlaceholderEmbeddingService implements EmbeddingService {
  providerName = "placeholder";
  dimensions = EMBEDDING_DIMENSIONS;

  async embedText(text: string): Promise<number[]> {
    return createPlaceholderEmbedding(text, this.dimensions);
  }

  async embedBatch(texts: string[]): Promise<number[][]> {
    return texts.map((text) => createPlaceholderEmbedding(text, this.dimensions));
  }
}

function createPlaceholderEmbedding(text: string, dimensions: number) {
  const vector = new Array<number>(dimensions).fill(0);
  const terms = getTerms(text);

  for (const term of terms) {
    addTermToVector(vector, term, 1);
  }

  for (let index = 0; index < terms.length - 1; index += 1) {
    addTermToVector(vector, `${terms[index]} ${terms[index + 1]}`, 0.5);
  }

  return normalizeVector(vector);
}

function getTerms(text: string) {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .map((term) => term.trim())
    .filter((term) => term.length > 1);
}

function addTermToVector(vector: number[], term: string, weight: number) {
  const hash = createHash("sha256").update(term).digest();
  const dimension = hash.readUInt32BE(0) % vector.length;
  const sign = hash[4] % 2 === 0 ? 1 : -1;
  vector[dimension] += sign * weight;
}

function normalizeVector(vector: number[]) {
  const magnitude = Math.sqrt(vector.reduce((total, value) => total + value * value, 0));

  if (magnitude === 0) {
    return vector;
  }

  return vector.map((value) => Number((value / magnitude).toFixed(8)));
}
