# Performance measurement (NFR-01, S1-40)

Targets: dashboard and list pages load in under three seconds; standard read API responses
in under one second.

## What the code records

- Every API response carries `Server-Timing: app;dur=<ms>` and `X-Response-Time`, visible
  in the browser developer tools (Network tab → request → Timing).
- Requests slower than one second are logged on the API console with `SLOW`. Set
  `LOG_TIMINGS=true` to log every request.
- The portal is built by Vite into one small bundle (about 71 KB gzipped for Sprint 1).

## How to measure

1. Open the portal in Chrome, open developer tools, Network tab, tick **Disable cache**.
2. Log in and load `/dashboard`, `/admin/accounts` and `/admin/audit`; note **Load** at the
   bottom of the Network tab, and the `Server-Timing` of each `/api` request.
3. Repeat three times and record the median below.

| Page / endpoint | Page load | API time | Date and environment |
|---|---|---|---|
| Login page | | | |
| Dashboard (System Admin) | | | |
| Accounts list | | | |
| Audit log | | | |
| `GET /api/auth/me` | – | | |
| `GET /api/users` | – | | |
| `GET /api/audit-logs` | – | | |
