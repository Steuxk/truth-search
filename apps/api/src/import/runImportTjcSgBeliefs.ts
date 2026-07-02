import "dotenv/config";
import { closeDatabaseConnection } from "../db/client.js";
import { importTjcSgBeliefs } from "./importTjcSgBeliefs.js";

try {
  const result = await importTjcSgBeliefs({
    beliefsDirectory: process.env.TJC_SG_BELIEFS_DIR,
    logger: console
  });

  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await closeDatabaseConnection();
}
