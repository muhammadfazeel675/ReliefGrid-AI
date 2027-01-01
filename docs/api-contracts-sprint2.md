# ReliefGrid AI API contracts (Sprint 2)

General rules (errors, session, roles) are in `api-contracts.md`. "Admins" means System Admin and
NGO Admin. Dates in filters are ISO 8601 times.

## Incidents (IM-01, IM-02, IM-07, IM-08, IM-09)

Admins see every incident. Field coordinators and warehouse managers see only incidents they are
assigned to; any other incident answers 404.

| Method | Path | Access | Body / query |
|---|---|---|---|
| POST | `/api/incidents` | Admins | `{ type, locationText, lat, lng, severity, affectedPopulation, injuriesReported?, remoteness, description? }` → 201 `{ incident }` |
| GET | `/api/incidents` | Admins, coordinators, warehouse managers | `?q&type&severity&status&location&from&to&archived` → `{ incidents, total }`. Resolved incidents are left out unless `archived`, `status` or `q` is given |
| GET | `/api/incidents/:incidentId` | same | `{ incident }` |
| PATCH | `/api/incidents/:incidentId/severity` | Admins, assigned coordinators | `{ level, reason }` changes the score level |
| POST | `/api/incidents/:incidentId/assignments` | Admins | `{ userIds: [...] }` |
| DELETE | `/api/incidents/:incidentId/assignments/:userId` | Admins | – |

### Severity score

0 to 100, the sum of: type (earthquake 20, flood or fire 15, displacement 10, other 5), people
affected (5,000 or more 40, 1,000 or more 30, 500 or more 20, 100 or more 10), injuries 20, and
access (remote 20, rural 10, semi-urban 5). Critical from 80, High from 55, Medium from 40.

## Status, notes and timeline (IM-03, IM-04, IM-05)

| Method | Path | Access | Body / query |
|---|---|---|---|
| PATCH | `/api/incidents/:incidentId/status` | Admins | `{ status }`; only the next step of reported → active → contained → resolved, otherwise 409 `INVALID_TRANSITION` |
| GET, POST | `/api/incidents/:incidentId/notes` | Admins and assigned staff | `{ text }`; notes cannot be changed or deleted |
| GET | `/api/incidents/:incidentId/timeline` | same | `?order=newest\|oldest` → `{ entries }` |
| GET | `/api/incidents/:incidentId/timeline/export` | same | CSV |

## Relief requests (RR-01, RR-05, RR-06, RR-09, RR-10)

| Method | Path | Access | Body / query |
|---|---|---|---|
| POST | `/api/public/requests` | public, 30 per 15 minutes per address | `{ submitterName?, locationText, lat?, lng?, householdSize, needType, needDescription }` → 201 `{ referenceNo, submittedAt }`. Linked to the nearest open incident within 50 km |
| GET | `/api/requests` | Admins; coordinators see their own | `?q&needType&urgency&status&incident&coordinator&location&from&to` → `{ requests, total }` |
| GET | `/api/requests/stats` | same | same filters → `{ total, byStatus, byNeedType }` |
| GET | `/api/requests/:referenceNo` | same | `{ request }` |
| PATCH | `/api/requests/:referenceNo/verify` | Admins | pending → in review |
| GET | `/api/requests/:referenceNo/coordinators` | Admins | coordinators with workload and `nearby` |
| PATCH | `/api/requests/:referenceNo/assign` | Admins | `{ coordinatorId }`; 409 when not verified or already assigned |
| POST | `/api/requests/:referenceNo/notes` | Admins, assigned coordinator | `{ text }` |

`classification`, `duplicateFlag` and `priorityScore` are `null` until the AI stories are built.
Until then `urgency` comes from a simple rule on the need type and household size.

## Volunteers (VS-01, VS-03, VS-07)

| Method | Path | Access | Body / query |
|---|---|---|---|
| POST | `/api/volunteers` | public | `{ name, email, phone, organization, locationText, skills: [...] }`; 409 `DUPLICATE_EMAIL` |
| GET | `/api/volunteers` | Admins, coordinators | `?q&skills=a,b&available&location&organization` (must have all skills) |
| GET | `/api/volunteers/me` | Volunteer | own profile |
| PATCH | `/api/volunteers/me/availability` | Volunteer | `{ available }` |
| GET | `/api/volunteers/skills` | public | skills offered on the form |
| GET, POST, PATCH | `/api/volunteers/skills/all`, `/skills`, `/skills/:id` | System Admin | manage the skills |

## Warehouses and stock (WI-01, WI-02, WI-03, WI-07, WI-08)

| Method | Path | Access | Body / query |
|---|---|---|---|
| GET, POST | `/api/warehouses` | System Admin | `{ name, address, lat, lng, capacity, managerId }` |
| PUT | `/api/warehouses/:id` | System Admin | same body |
| PATCH | `/api/warehouses/:id/status` | System Admin | `{ active }` |
| POST | `/api/warehouses/:id/transactions` | manager of that warehouse | `{ type: "in"\|"out", item, quantity, reference, expiresAt? }` → `{ transaction, balance }`; 403 `NOT_WAREHOUSE_MANAGER`, 404 `ITEM_NOT_FOUND`, 422 `NOT_ENOUGH_STOCK` |
| POST | `/api/warehouses/:id/transactions/:txId/reverse` | same | `{ reason }` |
| GET | `/api/inventory` | Admins, warehouse managers (own) | `?warehouse` → `{ warehouses, levels, totals }` |
| GET | `/api/items/suggest` | same | `?q` (two characters or more) |
| GET | `/api/items/:code` and `/history`, `/history/export` | same | `?type&from&to`; the export is CSV |

## Notifications and live updates

| Method | Path | Access | Response |
|---|---|---|---|
| GET | `/api/notifications` | any logged-in user | `{ unread, notifications }` |
| POST | `/api/notifications/read` | any logged-in user | marks all as read |
| WebSocket | `/api/realtime` | session cookie | `{ channel, event, data? }` |

Channels: `incidents`, `requests`, `volunteers`, `inventory`, `notifications`. A message only says
that something changed; the page then reloads its data through the API. While the connection is
down, open pages reload every 10 seconds instead.
