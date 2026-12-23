import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { config } from "dotenv";

/** Settings file given with `--env <file>` (e.g. .env.cloud for the online database), if any. */
function envFileArg(): string | undefined {
  const i = process.argv.indexOf("--env");
  if (i === -1) return undefined;
  const file = process.argv[i + 1];
  process.argv.splice(i, 2); // so scripts don't mistake it for their own arguments
  if (!file) throw new Error("--env needs a file name, e.g. --env .env.cloud");
  return file;
}

/**
 * With `--env <file>`: loads that file, e.g. .env.cloud holding the Turso database settings.
 * On your computer: creates .env.local with a random session secret and admin password the first time, then loads it.
 * On a server: settings come from the hosting dashboard (SESSION_SECRET already set), so no file is written.
 */
export function loadEnv(): { created: boolean } {
  const envFile = envFileArg();
  if (envFile) {
    if (!existsSync(envFile)) throw new Error(`${envFile} not found. Create it first (see DEPLOY.md).`);
    config({ path: envFile, quiet: true, override: true });
    if (!process.env.DATABASE_URL) throw new Error(`Set DATABASE_URL in ${envFile}.`);
    if (/PASTE-|CHOOSE-/.test(readFileSync(envFile, "utf8"))) throw new Error(`Fill in the PASTE-/CHOOSE- values in ${envFile} first.`);
    console.log(`  Using database ${process.env.DATABASE_URL.split("?")[0]}`);
    return { created: false };
  }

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
