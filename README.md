# Bonus

Staff log in, search for a person by name, and see each bonus that person has taken. They can then pick an amount (20K, 50K, 150K, 300K, 500K, 800K or 1.5M) and save a new bonus. Bonuses are never added together: each one is its own record with a date, who gave it and an optional note. Every open screen picks up changes within about 3 seconds.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · SQLite/libSQL + Drizzle ORM · change polling for live updates · Cloudflare Workers (OpenNext) + Turso online · JWT session cookies (jose) + bcrypt.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

The first run creates `.env.local` with a random session secret and admin password, builds the database in `data/bonus.db`, and creates the account **admin**. Its password is `ADMIN_PASSWORD` in `.env.local`.

For production:

```bash
npm run build
npm start          # add  -- -H 0.0.0.0  to reach it from phones on the same Wi-Fi
```

## Staff accounts

```bash
npm run user:add -- <username> <password> [Display name]
```

Running it with an existing username resets that account's password.

## Using it

1. Type a name in the search box. Results appear as you type, and each one shows its bonuses as separate coloured chips.
2. If the person isn't found, use **Add a new person** under the results.
3. Select a person, tap an amount, add a note if you want, and press **Save**.
4. Everyone else who has the app open sees the new bonus within about 3 seconds, highlighted. The **Шууд** (Live) dot shows the connection.
5. To remove a bonus given by mistake, use the bin icon next to it. On a computer it appears when you hover.

## Database

- The data lives in `data/bonus.db`. Back up that file.
- `npm run db:studio` opens a browser view of the tables.
- After changing `src/db/schema.ts`, run `npm run db:generate`. The new migration is applied on the next `npm run dev` / `npm start`.
- **Cloud database (Turso):** set `DATABASE_URL=libsql://<your-db>.turso.io` and `DATABASE_AUTH_TOKEN` in `.env.local`. No code changes are needed.

## Notes

- Live updates: each screen polls `/api/version` every 3 s (one row read) and reloads only when it changes. This works however many server copies run.
- If you serve the app over HTTPS, set `COOKIE_SECURE=true`.

## Put it online

See [DEPLOY.md](DEPLOY.md) for Cloudflare Workers (app), Turso (database) and connecting your own domain.
