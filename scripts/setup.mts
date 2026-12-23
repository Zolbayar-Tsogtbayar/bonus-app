import { loadEnv } from "./env.mts";

const { created } = loadEnv();

const { migrate } = await import("drizzle-orm/libsql/migrator");
const { count } = await import("drizzle-orm");
const bcrypt = (await import("bcryptjs")).default;
const { db, schema } = await import("../src/db/index.ts");

await migrate(db, { migrationsFolder: "./drizzle" });

const [{ n }] = await db.select({ n: count() }).from(schema.staff);
if (n === 0) {
  const username = (process.env.ADMIN_USERNAME ?? "admin").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!password) throw new Error("Set ADMIN_PASSWORD in .env.local");
  await db.insert(schema.staff).values({
    username,
    name: process.env.ADMIN_NAME ?? "Administrator",
    passwordHash: await bcrypt.hash(password, 12),
  });
  console.log(`\n  Created admin account "${username}". Its password is the ADMIN_PASSWORD setting (in .env.local on your computer)\n`);
} else if (created) {
  console.log("  Created .env.local");
}
console.log("  Database ready.");
