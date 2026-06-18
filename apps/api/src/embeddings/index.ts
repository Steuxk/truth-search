import { PlaceholderEmbeddingService } from "./placeholderEmbeddingService.js";
import type { EmbeddingService } from "./EmbeddingService.js";

export function createEmbeddingService(): EmbeddingService {
  const provider = (process.env.EMBEDDING_PROVIDER ?? "placeholder").toLowerCase();

  if (provider === "placeholder") {
    return new PlaceholderEmbeddingService();
  }

  throw new Error(`Unsupported EMBEDDING_PROVIDER "${provider}". Supported providers: placeholder.`);
}

export type { EmbeddingService };
