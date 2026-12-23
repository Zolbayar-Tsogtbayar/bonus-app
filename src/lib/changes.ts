import { eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";

const { appState } = schema;

/** Add this to the same db.batch() as a write, so screens notice the change. */
export function bumpVersion() {
  return db
    .update(appState)
    .set({ version: sql`${appState.version} + 1` })
    .where(eq(appState.id, 1));
}

export async function getVersion(): Promise<number> {
  const row = await db.select({ version: appState.version }).from(appState).where(eq(appState.id, 1)).get();
  return row?.version ?? 0;
}
