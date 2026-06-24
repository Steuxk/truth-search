import "dotenv/config";
import { closeDatabaseConnection } from "../db/client.js";
import { importTjcBibleStudyGuides } from "./importTjcBibleStudyGuides.js";

try {
  const result = await importTjcBibleStudyGuides({
    guidesDirectory: process.env.TJC_BSG_GUIDES_DIR,
    logger: console
  });
  console.log(JSON.stringify(result, null, 2));
} finally {
  await closeDatabaseConnection();
}
