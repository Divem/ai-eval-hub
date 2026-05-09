import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { resolveDbMaxConnections } from "@/lib/db/connection-options";

type DbClient = {
  sql: postgres.Sql;
  db: ReturnType<typeof drizzle>;
};

declare global {
  // eslint-disable-next-line no-var
  var __aiEvalHubDbClient: DbClient | undefined;
}

function createDbClient(): DbClient {
  const connectionString = process.env.DATABASE_URL!;

  const sql = postgres(connectionString, {
    prepare: false,
    max: resolveDbMaxConnections(),
    idle_timeout: 20,
    connect_timeout: 10,
  });

  return { sql, db: drizzle(sql) };
}

const client = globalThis.__aiEvalHubDbClient ?? createDbClient();
globalThis.__aiEvalHubDbClient = client;

export const sql = client.sql;
export const db = client.db;
