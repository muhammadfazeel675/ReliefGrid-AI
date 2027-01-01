# Deployment (NFR-03, S1-19, S1-20)

The portal and the API deploy together as one Vercel project: Vercel builds `frontend/` into
static files and runs `api/index.js` as a serverless function for every `/api/*` request.
Because both share one origin, the session cookie works without cross-site settings.

## MongoDB Atlas

1. Create a cluster (M0 is fine for the demo; daily backups with 7-day retention need M10 or
   higher: enable **Backup → Cloud Backup** and set the daily snapshot retention to 7 days).
2. **Database Access:** add a database user with a strong password.
3. **Network Access:** allow `0.0.0.0/0` (Vercel functions have no fixed IP).
4. **Connect → Drivers:** copy the connection string and add the database name, e.g.
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/reliefgrid`.

## Vercel

1. Push the repository to GitHub, then in Vercel choose **Add New → Project** and import it.
   Leave the root directory as the repository root; `vercel.json` sets the build.
2. Under **Settings → Environment Variables** add:

   | Name | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `MONGODB_URI` | Atlas connection string |
   | `JWT_SECRET` | a random string of at least 32 characters |
   | `APP_URL` | the Vercel URL, e.g. `https://reliefgrid-ai.vercel.app` |
   | `CORS_ORIGINS` | the same URL |
   | `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | your email provider's SMTP settings |

3. Deploy. Then create the first administrator from your laptop against the Atlas database:
   put the Atlas `MONGODB_URI`, `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `backend/.env`
   and run `npm run seed:admin --workspace backend`.
4. With the same `backend/.env`, run `npm run seed:items` once to fill the relief item catalogue.
   Until then no stock can be recorded. Running it again changes nothing.
5. Check `https://<your-app>/api/health` returns `"status": "ok"`.

Without SMTP settings, production emails are only written to the function logs, so users
cannot receive login codes. Gmail works with an app password (`smtp.gmail.com`, port 587).

## Live updates

`api/realtime.js` is a second function that holds the WebSocket connections
([Vercel WebSockets](https://vercel.com/docs/functions/websockets)). It needs **Fluid compute**,
under **Settings → Functions**. Functions do not share memory, so events pass between them through
the `realtimeevents` collection, which adds up to about two seconds. If the connection cannot be
opened, pages reload their data every 10 seconds instead.

After the first deployment, open the request dashboard, send a request from the public form in
another browser, and check in the browser's network tab that `/api/realtime` answers 101.

## Recovery

- **Rollback:** Vercel keeps every deployment. In **Deployments**, open the previous good one
  and choose **Promote to Production** (or **Instant Rollback**); it takes effect in seconds,
  well within the two-minute target.
- **Errors:** the API answers every failure with a JSON message and a reference id, and the
  portal shows a friendly error page instead of a blank screen.
- **Restart:** serverless functions start fresh on the next request; the database
  connection is re-established automatically.
- **AI service:** deploy `ai-service/` separately (for example on Render or Railway) and set
  `AI_SERVICE_URL`; the API keeps working if it is down.
