import "dotenv/config";
import { reindexEmbeddingsRequestSchema } from "@truth-search/shared";
import { closeDatabaseConnection } from "../db/client.js";
import { reindexChunkEmbeddings } from "./reindexEmbeddings.js";

try {
  const result = await reindexChunkEmbeddings(parseReindexArgs(process.argv.slice(2)));

  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await closeDatabaseConnection();
}

function parseReindexArgs(args: string[]) {
  const batchSizeArg = getOptionValue(args, "--batch-size");

  return reindexEmbeddingsRequestSchema.parse({
    all: args.includes("--all"),
    batchSize: batchSizeArg ? Number(batchSizeArg) : undefined
  });
}

function getOptionValue(args: string[], optionName: string) {
  const equalsPrefix = `${optionName}=`;
  const equalsArg = args.find((arg) => arg.startsWith(equalsPrefix));

  if (equalsArg) {
    return equalsArg.slice(equalsPrefix.length);
  }

  const optionIndex = args.indexOf(optionName);
  return optionIndex >= 0 ? args[optionIndex + 1] : undefined;
}
