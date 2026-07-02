import "dotenv/config";
import { closeDatabaseConnection } from "../db/client.js";
import { offeringFeastPaths } from "../ingestion/paths.js";
import { runOfferingFeastIngestion } from "../ingestion/runOfferingFeastIngestion.js";
import { importTrcMeetingMinutes } from "./importTrcMeetingMinutes.js";

try {
  if (!process.env.INGESTION_REVIEW_JSON_PATH) {
    await runOfferingFeastIngestion("ingest");
  }

  const result = await importTrcMeetingMinutes({
    reviewJsonPath: process.env.INGESTION_REVIEW_JSON_PATH ?? offeringFeastPaths.reviewJsonPath,
    logger: console
  });

  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await closeDatabaseConnection();
}
