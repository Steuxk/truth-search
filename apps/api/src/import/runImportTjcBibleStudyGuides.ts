import "dotenv/config";
import { closeDatabaseConnection } from "../db/client.js";
import { importTjcBibleStudyGuides } from "./importTjcBibleStudyGuides.js";
import { reindexMissingEmbeddingsAfterImport } from "./reindexAfterImport.js";

try {
  const result = await importTjcBibleStudyGuides({
    guidesDirectory: process.env.TJC_BSG_GUIDES_DIR,
    logger: console
  });
  const resultWithEmbeddings = await reindexMissingEmbeddingsAfterImport(result, console);
  console.log(JSON.stringify(resultWithEmbeddings, null, 2));
} finally {
  await closeDatabaseConnection();
}
