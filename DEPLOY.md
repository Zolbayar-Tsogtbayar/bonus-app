# Put the app online (Cloudflare + Turso)

The app runs on **Cloudflare Workers** and the data is kept in **Turso**, an online database. Every `git push` to GitHub redeploys the app automatically.

| Service | Purpose | Cost |
|---|---|---|
| GitHub | Stores the code | Free |
| [Turso](https://turso.tech) | Online database | Free plan is enough |
| Cloudflare Workers | Runs the app, with HTTPS | **Workers Paid, $5/month, recommended** (see the note on login below) |
| Cloudflare domain | Your web address | About $10/year for `.com` |

> **Why Workers Paid:** checking a password at login takes about 70 ms of computing. The free plan allows 10 ms per request, so logins may fail there with "Exceeded CPU limit". Everything else fits in the free plan.

---

## 1. Create the database (Turso)

1. Sign up at https://turso.tech with **Continue with GitHub**.
2. **Create Database**: name it `bonus` and choose the region **Tokyo** (closest to Mongolia).
3. Copy the database **URL** (`libsql://bonus-....turso.io`).
4. **Create Token**: choose read & write and no expiry, then copy the token.

## 2. Create the tables and the admin account (once, on your computer)

1. Open `.env.cloud` in the project folder. Fill in the Turso URL and token, and choose an admin password.
2. In the VS Code terminal, run:
   ```powershell
   npm run setup:cloud
   ```
   You should see `Created admin account "admin"` and `Database ready.`

`.env.cloud` is never uploaded to GitHub. Run `npm run setup:cloud` again whenever an update adds a database change. It is safe to run more than once.

## 3. Add the secrets to Cloudflare

Go to **Cloudflare dashboard → Workers & Pages → bonus-app → Settings → Variables and Secrets → + Add**. Add each of these as type **Secret**:

| Name | Value |
|---|---|
| `DATABASE_URL` | The Turso URL |
| `DATABASE_AUTH_TOKEN` | The Turso token |
| `SESSION_SECRET` | A long random text. Create it with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |

Click **Deploy**, or push to GitHub, so the app picks them up. `COOKIE_SECURE=true` is already set in `wrangler.jsonc`.

**Build settings** (**Settings → Build**) should be:
- Build command: `npx opennextjs-cloudflare build`
- Deploy command: `npx opennextjs-cloudflare deploy`

The Worker must be named **bonus-app**, the same as `name` in `wrangler.jsonc`.

## 4. Open the app

Open the `https://bonus-app.<your-subdomain>.workers.dev` address shown on the Worker's page, and log in with the admin username and password from `.env.cloud`.

## 5. Use your own domain

Go to **Workers & Pages → bonus-app → Settings → Domains & Routes → + Add → Custom domain**, and enter your domain, for example `bonus.example.com`. Because the domain is in your Cloudflare account, the DNS record and HTTPS are set up automatically.

## Staff accounts online

```powershell
npm run user:add:cloud -- <username> <password> [Name]
```

Running it with an existing username resets that account's password.

## Updating the app

```powershell
git add .
git commit -m "Describe the change"
git push
```

Cloudflare builds and deploys it in about 2 minutes.

## If something goes wrong

- **Errors:** check **Workers & Pages → bonus-app → Logs**, which has request logs with errors.
- **Login says the password is wrong:** make sure you ran `npm run setup:cloud`. To reset the password, run `npm run user:add:cloud -- admin NewPassword`.
- **"Exceeded CPU limit" at login:** switch to Workers Paid.

## How live updates work here

Each open screen checks every 3 seconds whether anything changed. It reads one tiny number, and reloads only when that number has moved. When the browser tab is hidden, the checks pause. So a bonus saved by one person shows up on everyone else's screen within about 3 seconds.
