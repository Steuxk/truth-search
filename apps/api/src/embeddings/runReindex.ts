import "dotenv/config";
import { closeDatabaseConnection } from "../db/client.js";
import { reindexChunkEmbeddings } from "./reindexEmbeddings.js";

try {
  const result = await reindexChunkEmbeddings({
    all: process.argv.includes("--all"),
    batchSize: 50
  });

  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await closeDatabaseConnection();
}
