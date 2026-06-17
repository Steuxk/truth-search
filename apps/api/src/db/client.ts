import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres, { type Sql } from "postgres";
import * as schema from "./schema.js";

type DatabaseClient = {
  db: PostgresJsDatabase<typeof schema>;
  sql: Sql;
};

let client: DatabaseClient | undefined;

export function getDatabaseUrl() {
  return process.env.DATABASE_URL;
}

export function getDatabase() {
  const databaseUrl = getDatabaseUrl();

  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not set");
  }

  if (!client) {
    const sqlClient = postgres(databaseUrl, {
      max: 5
    });

    client = {
      db: drizzle(sqlClient, { schema }),
      sql: sqlClient
    };
  }

  return client;
}

export async function checkDatabaseConnection() {
  const { sql } = getDatabase();
  await sql`select 1`;
}

export async function closeDatabaseConnection() {
  if (!client) {
    return;
  }

  await client.sql.end();
  client = undefined;
}
