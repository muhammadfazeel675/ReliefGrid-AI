# ReliefGrid AI

Disaster relief coordination platform: a React web portal, a Node.js/Express REST API on MongoDB,
and a Python FastAPI AI service.

```
frontend/     React + Tailwind web portal (features in src/features/<name>)
backend/      Express REST API (feature modules in src/modules/<name>)
ai-service/   FastAPI AI service skeleton
api/          Vercel serverless entry for the API
docs/         API contracts and sprint documentation
```

Each feature lives in its own folder and is picked up automatically, so modules can be added,
tested or replaced without editing shared files (NFR-07). See `docs/api-contracts.md` and
`docs/api-contracts-sprint2.md`.

## Run it locally

Needs Node.js 20 or newer.

```powershell
npm install
```

1. **Database.** Either put a MongoDB Atlas connection string in `backend/.env` as `MONGODB_URI`
   (copy `backend/.env.example` first), or start the built-in development database and leave
   that window open:

   ```powershell
   npm run dev:db --workspace backend
   ```

2. **Demo accounts.** Creates one active account per role (password `Demo!Pass123`):

   ```powershell
   npm run seed:demo --workspace backend
   ```

   For a real deployment use `npm run seed:admin --workspace backend` with
   `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` set in `backend/.env`.

3. **Relief items.** Fills the item catalogue used by the warehouse pages:

   ```powershell
   npm run seed:items
   ```

4. **API** (port 5000) and **portal** (port 5173), each in its own window:

   ```powershell
   npm run dev:api
   ```

   ```powershell
   npm run dev:web
   ```

5. Open http://localhost:5173 and log in. With no SMTP settings, emails (login codes,
   verification and reset links) are printed in the API window.

## Tests and lint

```powershell
npm test
npm run lint
```

The API tests start their own temporary MongoDB, so they never touch real data.
AI service: see `ai-service/README.md`.

The public pages need no login: `/request-help` (relief request) and `/volunteer/register`.

## Deploy

See `docs/deployment.md` for Vercel and MongoDB Atlas.
