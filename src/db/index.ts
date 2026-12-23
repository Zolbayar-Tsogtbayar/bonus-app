import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema";

type Db = LibSQLDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { libsqlClient?: Client; drizzleDb?: Db };

/**
 * Connects on first use, not on import: `next build` loads every route to inspect it,
 * and the database (or its settings) may not exist on the build machine.
 */
function getDb(): Db {
  if (!globalForDb.drizzleDb) {
    // One connection per server process, also kept across hot reloads in development.
    globalForDb.libsqlClient ??= createClient({
      url: process.env.DATABASE_URL ?? "file:./data/bonus.db",
      authToken: process.env.DATABASE_AUTH_TOKEN,
    });
    globalForDb.drizzleDb = drizzle(globalForDb.libsqlClient, { schema });
  }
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
