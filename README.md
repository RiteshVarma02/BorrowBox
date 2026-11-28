# BorrowBox

[![CI](https://github.com/RiteshVarma02/BorrowBox/actions/workflows/ci.yml/badge.svg)](https://github.com/RiteshVarma02/BorrowBox/actions/workflows/ci.yml)

**Never forget who has your stuff.** BorrowBox is a full-stack lend-and-borrow tracker. Record items or money you lend or borrow, set a due date, and get an email when it's due or overdue.

**Live demo:** _add your Vercel URL here_

<!-- Screenshots: add docs/screenshots/dashboard.png etc. and reference them here -->

## Features

- **Secure auth:** register, email verification, login/logout, forgot/reset/change password
- **Silent session refresh:** short-lived access token + rotating, hashed refresh token in HttpOnly cookies. The UI refreshes on `401` and retries automatically
- **Contacts:** the people you lend to and borrow from
- **Transactions:** items or money, lent or borrowed, with due dates, notes and status (active / returned / cancelled)
- **Search, filters and pagination:** filters live in the URL, so views survive refresh and can be shared
- **Dashboard:** active / returned / overdue counts, money lent and borrowed, due today, recent activity
- **Reminders:** a daily 09:00 IST run emails due-today and overdue reminders (idempotent; works on sleeping free hosts through an external scheduler)
- **Hardened:** Helmet, CSP, CORS allow-list, two-tier rate limiting, validation of every input, per-user ownership on every query. See the [security audit](docs/SECURITY_AUDIT.md)

## Tech stack

| Layer        | Technologies                                                              |
| ------------ | ------------------------------------------------------------------------- |
| Frontend     | React 19, Vite 8, React Router 8, TanStack Query 5, Axios, Tailwind CSS 4 |
| Backend      | Node.js 22 (ES modules), Express 5, MongoDB, Mongoose 9                   |
| Auth         | JWT (HS256), bcrypt, HttpOnly cookies, SHA-256 hashed one-time tokens     |
| Security     | Helmet, CORS, express-rate-limit, express-validator                       |
| Email / jobs | Nodemailer + Mailgen (any SMTP), node-cron or an external scheduler       |
| Tooling      | oxlint, Prettier, GitHub Actions CI                                       |
| Hosting      | Vercel (frontend + `/api` proxy), Render (API), MongoDB Atlas             |

## Architecture

```text
┌──────────── Browser: React SPA ────────────┐
│ Page → TanStack Query → API module → Axios │
│        (cache, invalidation)   (cookies,   │
│                                 refresh)   │
└──────────────────┬─────────────────────────┘
                   │ same-origin /api (Vite proxy in dev, Vercel rewrite in prod)
┌──────────────────▼─────────────────────────┐
│ Express API /api/v1                        │
│ helmet → CORS → rate limit → route →       │
│ verifyJWT → validator → controller →       │
│ Mongoose → MongoDB Atlas                   │
│                                            │
│ POST /jobs/reminders ← scheduler 09:00 IST │
└────────────────────────────────────────────┘
```

## Repository structure

```text
BorrowBox/
├── backend/        Express API          → backend/src/{config,controllers,routes,middlewares,models,validators,jobs,utils}
├── frontend/       React SPA            → frontend/src/{api,features,components,layouts,routes,lib,hooks}
├── docs/           PRDs, security audit, deployment guide
├── render.yaml     Render blueprint for the API
└── .github/        CI workflow
```

## Getting started

**Prerequisites:** Node.js 22+, a MongoDB database (local or Atlas), and SMTP credentials if you want real emails (optional locally).

```bash
# 1. API
cd backend
cp .env.example .env        # fill in MONGO_URI and the two token secrets at minimum
npm install
npm run dev                 # http://localhost:3000

# 2. Frontend (second terminal)
cd frontend
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173  ← open this
```

In development, Vite proxies `/api` to `http://localhost:3000`, so cookies work without any CORS setup.

## Environment variables

### `backend/.env`

| Variable                                              | Required    | Description                                                   |
| ----------------------------------------------------- | ----------- | ------------------------------------------------------------- |
| `NODE_ENV`                                            | yes         | `development` or `production`                                 |
| `PORT`                                                | no          | default `3000` (hosts set it)                                 |
| `TZ`                                                  | recommended | `Asia/Kolkata`, the calendar day used for due/overdue         |
| `TRUST_PROXY`                                         | no          | number of proxies in front of the API (default `1`)           |
| `MONGO_URI`                                           | yes         | MongoDB connection string                                     |
| `CLIENT_URL`                                          | yes         | frontend URL, used in email links                             |
| `CORS_ORIGIN`                                         | no          | comma-separated origins; defaults to `CLIENT_URL`             |
| `ACCESS_TOKEN_SECRET`                                 | yes         | ≥ 32 random characters in production                          |
| `ACCESS_TOKEN_EXPIRY`                                 | no          | default `15m`                                                 |
| `REFRESH_TOKEN_SECRET`                                | yes         | ≥ 32 random characters in production                          |
| `REFRESH_TOKEN_EXPIRY`                                | no          | default `7d`                                                  |
| `COOKIE_SAME_SITE`                                    | no          | `lax` (default) or `none`                                     |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | for email   | any SMTP provider; emails are skipped if `SMTP_HOST` is empty |
| `MAIL_FROM`                                           | for email   | e.g. `"BorrowBox <you@example.com>"`                          |
| `ENABLE_CRON`                                         | no          | `true` to run the 09:00 IST job in-process (always-on hosts)  |
| `CRON_SECRET`                                         | no          | enables `POST /api/v1/jobs/reminders` for external schedulers |

The API refuses to start if a required variable is missing.

### `frontend/.env`

| Variable            | Default   | Description                                 |
| ------------------- | --------- | ------------------------------------------- |
| `VITE_API_BASE_URL` | `/api/v1` | keep relative so the dev/prod proxy is used |

## API reference

Base URL `/api/v1`. 🔒 = requires the `accessToken` cookie (or `Authorization: Bearer <token>`).

```json
{ "statusCode": 200, "success": true, "message": "…", "data": {} }
```

Errors: `{ "success": false, "message": "…", "errors": [{ "field": "message" }] }`, with `422` for validation, `401`/`403` for auth, `404` for missing _or not yours_, `409` for conflicts and `429` for rate limits.

| Area            | Method               | Endpoint                         | Notes                                                                    |
| --------------- | -------------------- | -------------------------------- | ------------------------------------------------------------------------ |
| Health          | GET                  | `/healthcheck`                   | 503 if the database is down                                              |
| Auth            | POST                 | `/auth/register`                 | rate-limited                                                             |
|                 | POST                 | `/auth/login`                    | rate-limited; sets cookies                                               |
|                 | POST                 | `/auth/refresh`                  | rotates the refresh token                                                |
|                 | POST                 | `/auth/logout` 🔒                | revokes the refresh token                                                |
|                 | GET                  | `/auth/me` 🔒                    |                                                                          |
|                 | GET                  | `/auth/verify-email/:token`      |                                                                          |
|                 | POST                 | `/auth/resend-verification` 🔒   | rate-limited                                                             |
|                 | POST                 | `/auth/forgot-password`          | same response for any email                                              |
|                 | POST                 | `/auth/reset-password/:token`    | signs out all sessions                                                   |
|                 | POST                 | `/auth/change-password` 🔒       | signs out other sessions                                                 |
| Contacts 🔒     | GET / POST           | `/contacts`                      |                                                                          |
|                 | GET / PATCH / DELETE | `/contacts/:id`                  | delete → 409 if it has transactions                                      |
| Transactions 🔒 | GET                  | `/transactions`                  | `page, limit (≤50), status, type, assetType, contactId, overdue, search` |
|                 | POST                 | `/transactions`                  |                                                                          |
|                 | GET / PATCH / DELETE | `/transactions/:id`              | PATCH → 409 if returned                                                  |
|                 | PATCH                | `/transactions/:id/updatestatus` | `{ "transactionStatus": "returned" }`                                    |
| Dashboard 🔒    | GET                  | `/dashboard`                     | summary, due today, recent 5                                             |
| Jobs            | POST                 | `/jobs/reminders`                | `x-cron-secret` header                                                   |

<details>
<summary>Example: create a transaction</summary>

```http
POST /api/v1/transactions
Content-Type: application/json

{
  "contactId": "6650c0ffee0000000000abcd",
  "type": "lend",
  "assetType": "item",
  "item": { "name": "Geometry Box", "description": "Camlin" },
  "dueDate": "2026-12-05",
  "notes": "Return after the exam"
}
```

For money, send `"assetType": "money", "amount": 500, "currency": "INR"` instead of `item`. The response is `201` with the created transaction in `data`.

</details>

## How auth works

1. **Login:** the API sets `accessToken` (15 min) and `refreshToken` (7 days) as `HttpOnly; Secure; SameSite=Lax` cookies. Tokens never appear in a response body.
2. **Requests:** the browser sends the cookies; `verifyJWT` checks the signature (HS256 only), loads the user and rejects inactive accounts.
3. **Expiry:** on `401`, the frontend makes one shared `/auth/refresh` call and replays the failed requests.
4. **Rotation:** every refresh issues a new refresh token. Only its SHA-256 hash is stored, so the previous token stops working. Logout and password reset revoke it.
5. **Email links:** verification and reset tokens are 32 random bytes, stored hashed, single-use, valid for 20 minutes.

## Deployment

Free hosting with Vercel + Render + MongoDB Atlas, with a Render blueprint and a Vercel config included. Step-by-step guide: **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)**.

## Documentation

- [Deployment guide](docs/DEPLOYMENT.md)
- [Security audit](docs/SECURITY_AUDIT.md)
- [Backend PRD](docs/BorrowBox_Backend_PRD.md)
- [Frontend PRD](docs/BorrowBox_Frontend_PRD.md)
- [Frontend README](frontend/README.md)

## Roadmap

- [ ] Automated tests (Jest + Supertest, Vitest + Testing Library)
- [ ] Admin panel
- [ ] Reminder records with retries (BullMQ + Redis)
- [ ] Partial repayments for money transactions
