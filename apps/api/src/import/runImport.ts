import "dotenv/config";
import { closeDatabaseConnection } from "../db/client.js";
import { importLocalDocuments } from "./importDocuments.js";
import { reindexMissingEmbeddingsAfterImport } from "./reindexAfterImport.js";

try {
  const result = await importLocalDocuments({ logger: console });
  const resultWithEmbeddings = await reindexMissingEmbeddingsAfterImport(result, console);
  console.log(JSON.stringify(resultWithEmbeddings, null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await closeDatabaseConnection();
}
