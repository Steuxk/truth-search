import "dotenv/config";
import { closeDatabaseConnection } from "../db/client.js";
import { importTjcSgBibleReadings } from "./importTjcSgBibleReadings.js";

try {
  const result = await importTjcSgBibleReadings({
    readingsDirectory: process.env.TJC_SG_BIBLE_READINGS_DIR,
    logger: console
  });

  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await closeDatabaseConnection();
}
