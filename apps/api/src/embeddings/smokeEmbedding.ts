import "dotenv/config";
import { createEmbeddingService } from "./index.js";

const embeddingService = createEmbeddingService();
const embedding = await embeddingService.embedText("foot washing");

console.log(
  JSON.stringify(
    {
      provider: embeddingService.providerName,
      dimensions: embeddingService.dimensions,
      returnedDimensions: embedding.length,
      ok: embedding.length === embeddingService.dimensions
    },
    null,
    2
  )
);

if (embedding.length !== embeddingService.dimensions) {
  process.exitCode = 1;
}
