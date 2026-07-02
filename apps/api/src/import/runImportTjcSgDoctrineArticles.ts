import "dotenv/config";
import { closeDatabaseConnection } from "../db/client.js";
import { importTjcSgDoctrineArticles } from "./importTjcSgDoctrineArticles.js";
import { reindexMissingEmbeddingsAfterImport } from "./reindexAfterImport.js";

try {
  const result = await importTjcSgDoctrineArticles({
    articlesDirectory: process.env.TJC_SG_DOCTRINE_ARTICLES_DIR,
    logger: console
  });
  const resultWithEmbeddings = await reindexMissingEmbeddingsAfterImport(result, console);

  console.log(JSON.stringify(resultWithEmbeddings, null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await closeDatabaseConnection();
}
