# BorrowBox

**Never forget who has your stuff.** BorrowBox is a full-stack lend-and-borrow tracker. Record items or money you lend or borrow, set a due date, and get an email reminder when it's due or overdue.

> Lent a calculator to Arun with a due date of Friday? BorrowBox emails you that morning, and again if it's still not back.

<!-- Add screenshots here once the UI is running, e.g. docs/screenshots/dashboard.png -->

## Features

- **Secure auth**: register, login, logout, email verification, forgot/reset/change password
- **Silent session refresh**: short-lived access token + rotating refresh token in HttpOnly cookies; the UI refreshes on `401` and retries automatically
- **Contacts**: manage the people you lend to and borrow from
- **Transactions**: track **items** or **money**, **lent** or **borrowed**, with due dates and notes
- **Search, filters and pagination**: by status, type, asset type, contact, overdue, and free-text search; filters live in the URL so views are shareable
- **Dashboard**: active / returned / overdue counts, total money lent and borrowed, due today, recent activity
- **Automatic reminders**: a daily 9:00 AM IST job emails due-today and overdue reminders
- **Production hardening**: Helmet, CORS allow-list, two-tier rate limiting, request validation, centralised error handling, ownership checks on every query

## Tech Stack

| Layer    | Technologies                                                                                      |
| -------- | ------------------------------------------------------------------------------------------------- |
| Frontend | React 19, Vite, React Router, TanStack Query, Axios, Tailwind CSS                                 |
| Backend  | Node.js (ES modules), Express 5, MongoDB, Mongoose                                                |
| Auth     | JWT access + refresh tokens, bcrypt, HttpOnly cookies, hashed one-time email/reset tokens         |
| Security | Helmet, CORS, express-rate-limit, express-validator                                               |
| Email    | Nodemailer + Mailgen (Mailtrap in development)                                                    |
| Jobs     | node-cron                                                                                         |

## Architecture

```text
┌──────────────── Browser (React SPA) ────────────────┐
│ Page → TanStack Query hook → API service → Axios    │
│         (cache, refetch)       (URLs)    (cookies,  │
│                                           refresh)  │
└───────────────────────┬─────────────────────────────┘
                        │ HTTPS + HttpOnly cookies
┌───────────────────────▼─────────────────────────────┐
│ Express API  /api/v1                                │
│ rate limit → route → verifyJWT → validator →        │
│ controller → Mongoose → MongoDB                     │
│                                                     │
│ node-cron (09:00 IST) → find due/overdue → email    │
└─────────────────────────────────────────────────────┘
```

## Repository Structure

```text
BorrowBox/
├── backend/            Express API (see backend/src)
│   └── src/
│       ├── controllers/   request handlers
│       ├── routes/        URL → middleware → controller
│       ├── middlewares/   auth, validation, rate limit, errors
│       ├── models/        User, Contact, Transaction
│       ├── validators/    express-validator rules
│       ├── jobs/          daily reminder cron job
│       └── utils/         APIResponse, APIError, asyncHandler, mail
├── frontend/           React app (see frontend/README.md)
│   └── src/
│       ├── api/           axios instance + refresh interceptor
│       ├── features/      auth, dashboard, contacts, transactions
│       ├── components/    shared UI
│       ├── layouts/       app + auth layouts
│       └── routes/        route guards
├── docs/               backend + frontend PRDs
└── postman/            API collection
```

## Getting Started

### Prerequisites

- Node.js 22+
- MongoDB (local or a free MongoDB Atlas cluster)
- A Mailtrap account (or any SMTP credentials) for emails

### 1. Backend

```bash
cd backend
cp .env.example .env     # then fill in the values (see below)
npm install
npm run dev              # http://localhost:3000
```

### 2. Frontend (in a second terminal)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev              # http://localhost:5173  ← open this
```

In development, Vite proxies `/api` to `http://localhost:3000`, so the browser sees one origin and cookies work without any CORS setup.

## Environment Variables

### `backend/.env`

| Variable                       | Example                                   | Description                                   |
| ------------------------------ | ----------------------------------------- | --------------------------------------------- |
| `NODE_ENV`                     | `development`                             | `production` hides stack traces               |
| `PORT`                         | `3000`                                    | API port                                      |
| `MONGO_URI`                    | `mongodb://127.0.0.1:27017/borrowbox`     | MongoDB connection string                     |
| `CORS_ORIGIN`                  | `http://localhost:5173`                   | Comma-separated allowed origins               |
| `CLIENT_URL`                   | `http://localhost:5173`                   | Frontend URL, used in email links             |
| `ACCESS_TOKEN_SECRET`          | long random string                        | JWT access token secret                       |
| `ACCESS_TOKEN_EXPIRY`          | `15m`                                     | Access token lifetime                         |
| `REFRESH_TOKEN_SECRET`         | long random string                        | JWT refresh token secret                      |
| `REFRESH_TOKEN_EXPIRY`         | `7d`                                      | Refresh token lifetime                        |
| `MAILTRAP_SMTP_HOST`           | `sandbox.smtp.mailtrap.io`                | SMTP host                                     |
| `MAILTRAP_SMTP_PORT`           | `2525`                                    | SMTP port                                     |
| `MAILTRAP_SMTP_USER`           |                                           | SMTP username                                 |
| `MAILTRAP_SMTP_PASS`           |                                           | SMTP password                                 |
| `FORGOT_PASSWORD_REDIRECT_URL` | `http://localhost:5173/reset-password`    | Frontend page that receives the reset token   |

### `frontend/.env`

| Variable            | Example   | Description                |
| ------------------- | --------- | -------------------------- |
| `VITE_API_BASE_URL` | `/api/v1` | API base path (proxied in dev) |

Never commit `.env` files; both are git-ignored.

## API Reference

Base URL: `http://localhost:3000/api/v1`. 🔒 = requires authentication (cookie or `Authorization: Bearer <token>`).

All responses share one shape:

```json
{ "statusCode": 200, "success": true, "message": "…", "data": { } }
```

Errors return `{ "success": false, "message": "…", "errors": [{ "field": "message" }] }`, with `422` for validation failures.

| Area         | Method | Endpoint                                    | Notes                                   |
| ------------ | ------ | ------------------------------------------- | --------------------------------------- |
| Health       | GET    | `/healthcheck`                              |                                         |
| Auth         | POST   | `/auth/register`                            | rate-limited                            |
|              | POST   | `/auth/login`                               | rate-limited, sets cookies              |
|              | POST   | `/auth/refresh`                             | rotates the refresh token               |
|              | POST   | `/auth/logout` 🔒                           | revokes the refresh token               |
|              | GET    | `/auth/me` 🔒                               |                                         |
|              | GET    | `/auth/verify-email/:token`                 |                                         |
|              | POST   | `/auth/resend-verification` 🔒              | rate-limited                            |
|              | POST   | `/auth/forgot-password`                     | rate-limited                            |
|              | POST   | `/auth/reset-password/:token`               |                                         |
|              | POST   | `/auth/change-password` 🔒                  | rate-limited                            |
| Contacts     | GET    | `/contacts` 🔒                              | sorted by name                          |
|              | POST   | `/contacts` 🔒                              |                                         |
|              | GET    | `/contacts/:id` 🔒                          |                                         |
|              | PATCH  | `/contacts/:id` 🔒                          |                                         |
|              | DELETE | `/contacts/:id` 🔒                          | `409` if the contact has transactions   |
| Transactions | GET    | `/transactions` 🔒                          | `page, limit, status, type, assetType, contactId, overdue, search` |
|              | POST   | `/transactions` 🔒                          |                                         |
|              | GET    | `/transactions/:id` 🔒                      | contact populated                       |
|              | PATCH  | `/transactions/:id` 🔒                      | `409` if already returned               |
|              | DELETE | `/transactions/:id` 🔒                      |                                         |
|              | PATCH  | `/transactions/:id/updatestatus` 🔒         | body `{ "transactionStatus": "returned" }` |
| Dashboard    | GET    | `/dashboard` 🔒                             | summary, due today, recent 5            |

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

```json
{
  "statusCode": 201,
  "success": true,
  "message": "Transaction created successfully.",
  "data": {
    "_id": "6650c0ffee0000000000beef",
    "type": "lend",
    "assetType": "item",
    "item": { "name": "Geometry Box", "description": "Camlin" },
    "status": "active",
    "dueDate": "2026-12-05T00:00:00.000Z"
  }
}
```

For money, send `"assetType": "money", "amount": 500, "currency": "INR"` instead of `item`.
</details>

A full Postman collection lives in [`postman/`](postman/).

## How Auth Works

1. **Login**: the API sets `accessToken` (short-lived) and `refreshToken` (long-lived) as HttpOnly cookies. JavaScript never reads them, which protects them from XSS.
2. **Every request**: the browser attaches the cookies; `verifyJWT` loads the user and checks `isActive`.
3. **Access token expires**: the frontend's Axios interceptor catches the `401`, calls `/auth/refresh` once (even if several requests failed together), and replays the original requests.
4. **Refresh token**: it rotates on every refresh and is stored server-side, so **logout revokes it** immediately.
5. **Email and reset tokens**: random 20-byte tokens. Only their SHA-256 hash is stored, and they expire after 20 minutes.

## Reminder Job

`backend/src/jobs/reminder.job.js` runs every day at **09:00 Asia/Kolkata**. It:

- emails the owner about **active** transactions **due today**, and those already **overdue**
- skips inactive or unverified users
- sets `reminderSent` / `overdueReminderSent` so each email goes out once (changing the due date resets them)

To test it without waiting, call `runReminders()` once (for example from a temporary script or route).

## Security Notes

- Passwords hashed with bcrypt; secrets and tokens never logged
- Every contact/transaction query is scoped by `user: req.user._id`, so users can only reach their own data
- Rate limits: **10 requests / 15 min** on sensitive auth routes, **300 / 15 min** across the API
- Inputs validated with express-validator; regex search input is escaped
- `express-mongo-sanitize` isn't used because it's incompatible with Express 5; validators cover this instead

## Roadmap

- [ ] Admin panel (user management, system stats)
- [ ] Reminder records with retries (BullMQ + Redis)
- [ ] Partial repayments for money transactions
- [ ] Automated tests (Jest + Supertest, Vitest + Testing Library)
- [ ] Deployment (API + SPA + MongoDB Atlas)
