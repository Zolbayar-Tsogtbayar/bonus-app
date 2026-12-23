import { createClient } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema";

type Db = LibSQLDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { drizzleDb?: Db };

// Cloudflare Workers forbid reusing a connection across requests, so there each query
// gets its own client. The HTTP client is cheap to create: it connects on first query.
const onCloudflare = typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";

function connect(): Db {
  const client = createClient({
    url: process.env.DATABASE_URL ?? "file:./data/bonus.db",
    authToken: process.env.DATABASE_AUTH_TOKEN,
  });
  return drizzle(client, { schema });
}

/**
 * Connects on first use, not on import: `next build` loads every route to inspect it,
 * and the database (or its settings) may not exist on the build machine.
 */
function getDb(): Db {
  if (onCloudflare) return connect();
  // On a normal Node server: one connection per process, kept across hot reloads in development.
  globalForDb.drizzleDb ??= connect();
  return globalForDb.drizzleDb;
}

export const db = new Proxy({} as Db, {
  get(_target, prop) {
    const real = getDb();
    const value = Reflect.get(real, prop, real);
    return typeof value === "function" ? value.bind(real) : value;
  },
});

export { schema };
