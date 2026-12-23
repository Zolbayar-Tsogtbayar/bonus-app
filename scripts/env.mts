import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { config } from "dotenv";

/**
 * On your computer: creates .env.local with a random session secret and admin password the first time, then loads it.
 * On a server: settings come from the hosting dashboard (SESSION_SECRET already set), so no file is written.
 */
export function loadEnv(): { created: boolean } {
  let created = false;
  if (!existsSync(".env.local") && !process.env.SESSION_SECRET) {
    const password = randomBytes(9).toString("base64url");
    writeFileSync(
      ".env.local",
      [
        "# Database: a local file by default. For Turso cloud use libsql://<db>.turso.io and set DATABASE_AUTH_TOKEN.",
        "DATABASE_URL=file:./data/bonus.db",
        "DATABASE_AUTH_TOKEN=",
        "",
        "# Signs login cookies. Keep it secret.",
        `SESSION_SECRET=${randomBytes(32).toString("hex")}`,
        "# Set to true when the app is served over HTTPS.",
        "COOKIE_SECURE=false",
        "",
        "# First admin account, created by `npm run setup` when no account exists yet.",
        "ADMIN_USERNAME=admin",
        `ADMIN_PASSWORD=${password}`,
        "ADMIN_NAME=Administrator",
        "",
      ].join("\n"),
    );
    created = true;
  }
  config({ path: ".env.local", quiet: true });
  for (const name of ["DATABASE_URL", "SESSION_SECRET"]) {
    if (!process.env[name]) throw new Error(`Missing setting ${name}. Add it in your hosting dashboard (see DEPLOY.md).`);
  }
  const url = process.env.DATABASE_URL ?? "file:./data/bonus.db";
  if (url.startsWith("file:")) mkdirSync("data", { recursive: true });
  return { created };
}
