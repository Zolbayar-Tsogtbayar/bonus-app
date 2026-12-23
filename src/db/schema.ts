import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** People who can log in and give bonuses. */
export const staff = sqliteTable("staff", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

/** People who receive bonuses. */
export const members = sqliteTable(
  "members",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    // Lower-cased copy of name: SQLite's lower() only folds ASCII, so search uses this.
    nameSearch: text("name_search").notNull(),
    createdBy: integer("created_by").references(() => staff.id, { onDelete: "set null" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (t) => [index("members_name_search_idx").on(t.nameSearch)],
);

/** One row per bonus given. Bonuses are never summed: each one is its own record. */
export const bonuses = sqliteTable(
  "bonuses",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    memberId: integer("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(),
    note: text("note"),
    givenBy: integer("given_by").references(() => staff.id, { onDelete: "set null" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (t) => [index("bonuses_member_idx").on(t.memberId, t.createdAt)],
);

/**
 * A single row whose version goes up on every change. Open screens poll it (one row read)
 * and reload their data only when it moves.
 */
export const appState = sqliteTable("app_state", {
  id: integer("id").primaryKey(),
  version: integer("version").notNull().default(0),
});
