# ReliefGrid AI API contracts (Sprint 1)

Sprint 2 endpoints are in `api-contracts-sprint2.md`.

ReliefGrid AI has three independent modules (NFR-07):

| Module | Folder | Tech | Talks to |
|---|---|---|---|
| Web portal | `frontend/` | React, Tailwind CSS | REST API over `/api` |
| REST API | `backend/` | Node.js, Express, MongoDB | MongoDB, SMTP, AI service |
| AI service | `ai-service/` | Python, FastAPI | called by the REST API |

All API responses are JSON. Errors always look like:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Please correct the highlighted fields", "details": { "email": "Email must be a valid email address" } } }
```

The session is a JWT in the `rg_session` httpOnly cookie (a `Authorization: Bearer` header also works). It lasts 30 minutes and is extended by `POST /api/auth/refresh`.

## Health

| Method | Path | Access | Response |
|---|---|---|---|
| GET | `/api/health` | public | `{ status, db }`; add `?deep=true` to include `aiService` |
| GET | `ai-service /health` | public | `{ status: "ok" }` |
| POST | `ai-service /classify` | API only | `{ label, confidence, model }` (placeholder until Sprint 3) |

## Authentication (AC-02, AC-04, AC-05)

| Method | Path | Body | Response |
|---|---|---|---|
| POST | `/api/auth/login` | `{ email, password }` | `{ mfaRequired, challengeId, expiresAt, email }`; 401 `INVALID_CREDENTIALS`, 403 `EMAIL_NOT_VERIFIED` / `ACCOUNT_SUSPENDED` |
| POST | `/api/auth/otp/verify` | `{ challengeId, code }` | `{ user, expiresAt }` and session cookie; 400 `OTP_INCORRECT` / `OTP_EXPIRED`, 423 `OTP_LOCKED` |
| POST | `/api/auth/refresh` | – | `{ expiresAt }` |
| POST | `/api/auth/logout` | `{ reason? }` | `{ ok }` |
| GET | `/api/auth/me` | – | `{ user, session }` |

## Email verification (AC-03)

| Method | Path | Body | Response |
|---|---|---|---|
| GET | `/api/verification/:token` | – | `{ valid, name, email }`; 400 `TOKEN_INVALID` / `TOKEN_EXPIRED` |
| POST | `/api/verification/activate` | `{ token, password }` | `{ ok, message }` |
| POST | `/api/verification/resend` | `{ email }` | `{ ok, message }` (same answer for unknown emails) |

## Password reset (AC-07)

| Method | Path | Body | Response |
|---|---|---|---|
| POST | `/api/password-reset/request` | `{ email }` | `{ ok, message }` |
| GET | `/api/password-reset/:token` | – | `{ valid, email }` |
| POST | `/api/password-reset/confirm` | `{ token, password }` | `{ ok, message }`; 400 when a previous password is reused |

## Accounts (AC-01, AC-06)

| Method | Path | Access | Body / query |
|---|---|---|---|
| POST | `/api/users` | System Admin | `{ name, email, role, organization, phone? }` → 201 `{ user }`; 409 `DUPLICATE_EMAIL` |
| GET | `/api/users` | System Admin, NGO Admin | `?search&role&status` → `{ users }` |
| GET | `/api/users/:id` | System Admin, NGO Admin | `{ user }` |
| PATCH | `/api/users/:id/status` | System Admin | `{ status: "active" \| "suspended", reason? }` |
| PATCH | `/api/users/:id/role` | System Admin | `{ role }` (applies at the user's next login) |

## Profile (AC-08)

| Method | Path | Body |
|---|---|---|
| GET | `/api/profile` | – |
| PATCH | `/api/profile` | `{ name?, organization?, phone? }` (email and role are ignored) |

## Audit log (AC-09)

| Method | Path | Access | Query |
|---|---|---|---|
| GET | `/api/audit-logs` | System Admin | `user, module, action, recordId, outcome, from, to, page, limit (10/25/50/100)` |
| GET | `/api/audit-logs/facets` | System Admin | distinct modules and actions |
| GET | `/api/audit-logs/export` | System Admin | same filters, returns CSV |

There are no update or delete endpoints, and the model refuses updates and deletes.

## Announcements (RA-05)

| Method | Path | Access | Body / query |
|---|---|---|---|
| GET | `/api/announcements` | any logged-in user | `?archived=true` for expired ones |
| POST | `/api/announcements` | System Admin, NGO Admin | `{ title, body, expiresAt? }` |

## Roles

`system_admin`, `ngo_admin`, `warehouse_manager`, `field_coordinator`, `volunteer`, `donor`.
