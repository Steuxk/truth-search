import "dotenv/config";
import { closeDatabaseConnection } from "../db/client.js";
import { importTjcSgDoctrineArticles } from "./importTjcSgDoctrineArticles.js";

try {
  const result = await importTjcSgDoctrineArticles({
    articlesDirectory: process.env.TJC_SG_DOCTRINE_ARTICLES_DIR,
    logger: console
  });

  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await closeDatabaseConnection();
}
