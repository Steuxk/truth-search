import "dotenv/config";
import { closeDatabaseConnection } from "../db/client.js";
import { importLocalDocuments } from "./importDocuments.js";

try {
  const result = await importLocalDocuments({ logger: console });
  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await closeDatabaseConnection();
}
