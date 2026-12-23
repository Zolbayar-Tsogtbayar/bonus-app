// Usage: npm run user:add[:cloud] -- <username> <password> [display name]
// Creates a login account, or resets the password of an existing one.
import { loadEnv } from "./env.mts";

loadEnv();
const [usernameArg, password, ...nameParts] = process.argv.slice(2);
if (!usernameArg || !password) {
  console.error("Usage: npm run user:add[:cloud] -- <username> <password> [display name]");
  process.exit(1);
}
if (password.length < 8) {
  console.error("Password must be at least 8 characters.");
  process.exit(1);
}

const { eq } = await import("drizzle-orm");
const bcrypt = (await import("bcryptjs")).default;
const { db, schema } = await import("../src/db/index.ts");

const username = usernameArg.trim().toLowerCase();
const name = nameParts.join(" ").trim() || usernameArg;
const passwordHash = await bcrypt.hash(password, 10);
const existing = await db.select().from(schema.staff).where(eq(schema.staff.username, username)).get();

if (existing) {
  await db
    .update(schema.staff)
    .set({ passwordHash, ...(nameParts.length ? { name } : {}) })
    .where(eq(schema.staff.id, existing.id));
  console.log(`Updated "${username}".`);
} else {
  await db.insert(schema.staff).values({ username, name, passwordHash });
  console.log(`Created "${username}".`);
}
