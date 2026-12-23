# Put the app online

The app goes on **Railway**, the database on **Turso**, and you connect your own **domain**.

Railway runs one server that stays on, which the live updates need. Turso is an online copy of the same database the app already uses, so no code changes are needed.

| Service | Purpose | Cost |
|---|---|---|
| [GitHub](https://github.com) | Stores the code. Railway reads it from there. | Free |
| [Turso](https://turso.tech) | Online database | Free plan is enough |
| [Railway](https://railway.com) | Runs the app, with HTTPS included | About $5/month |
| Domain registrar | Your web address | About $10–15/year for `.com` (Cloudflare, Namecheap). For `.mn`, use Datacom.mn. |

---

## 1. Create the online database (Turso)

1. Sign up at **https://turso.tech**. You can log in with GitHub.
2. Click **Create Database**, give it a name such as `bonus`, and pick the region closest to you, for example Tokyo or Singapore for Mongolia.
3. Open the database and copy its **URL**. It looks like `libsql://bonus-yourname.turso.io`.
4. Click **Create Token** and copy the token. Keep it secret.

You don't need to create any tables. The app creates them on its first start.

## 2. Put the code on GitHub

1. Create a **private** repository at https://github.com/new, named for example `bonus-app`.
2. In the VS Code terminal, inside the project folder:
   ```powershell
   git init
   git add .
   git commit -m "Bonus app"
   git branch -M main
   git remote add origin https://github.com/<your-username>/bonus-app.git
   git push -u origin main
   ```
   `.env.local` and the local database are **not** uploaded, because `.gitignore` excludes them.

## 3. Run the app on Railway

1. Sign up at **https://railway.com** with GitHub and choose a plan.
2. Click **New Project → Deploy from GitHub repo** and pick `bonus-app`.
3. Open the service, go to **Variables**, and add:

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | The Turso URL from step 1 (`libsql://…`) |
   | `DATABASE_AUTH_TOKEN` | The Turso token from step 1 |
   | `SESSION_SECRET` | A long random text. Create one with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
   | `COOKIE_SECURE` | `true` |
   | `ADMIN_USERNAME` | `admin` |
   | `ADMIN_PASSWORD` | A strong password for the first login |
   | `ADMIN_NAME` | The name shown in the app, for example `Администратор` |

4. Go to **Settings → Networking** and click **Generate Domain**. You get a free address like `bonus-app-production.up.railway.app`. Open it and log in to check that everything works.

Railway builds with `npm run build` and starts with `npm start`. Before starting, the app creates the database tables and the admin account.

## 4. Connect your own domain

1. Buy a domain, for example `bonus.mn` or `mybonus.com`.
2. In Railway, go to **Settings → Networking → Custom Domain** and enter it, for example `bonus.mn` or `app.bonus.mn`.
3. Railway shows a **DNS record**, usually a `CNAME`. Add that record in your domain registrar's DNS settings.
4. Wait a few minutes. DNS changes can sometimes take a few hours. Railway then issues the HTTPS certificate automatically.

## Updating the app later

Commit and push to GitHub, and Railway redeploys on its own:

```powershell
git add .
git commit -m "Describe the change"
git push
```

## Staff accounts on the online database

On your computer, put the Turso values into `.env.local`:

```
DATABASE_URL=libsql://bonus-yourname.turso.io
DATABASE_AUTH_TOKEN=<token>
```

Then run `npm run user:add -- <username> <password> [Name]`. Change the two lines back to `DATABASE_URL=file:./data/bonus.db` to go back to your local test database.

## Notes

- **Keep Railway at 1 replica.** Live updates travel inside the single server process.
- **Backups:** Turso keeps point-in-time backups. You can also export from the Turso dashboard.
- **Never share** `SESSION_SECRET`, `DATABASE_AUTH_TOKEN` or the admin password.
