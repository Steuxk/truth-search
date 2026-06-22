import "dotenv/config";
import { closeDatabaseConnection } from "../db/client.js";
import { importTjcOrgArticles } from "./importTjcOrgArticles.js";

try {
  const result = await importTjcOrgArticles({
    articlesDirectory: process.env.TJC_ORG_ARTICLES_DIR,
    logger: console
  });

  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await closeDatabaseConnection();
}
