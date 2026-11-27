# BorrowBox Backend

BorrowBox is a Node.js + Express backend for tracking items/money you lend or borrow, managing contacts, and getting reminder emails for due/overdue transactions.

## Tech Stack

- Node.js (ES Modules)
- Express 5
- MongoDB + Mongoose
- JWT (access + refresh token auth)
- express-validator
- express-rate-limit
- Nodemailer + Mailgen
- node-cron (daily reminder job)

## Features

- User authentication (`register`, `login`, `refresh`, `logout`, `me`)
- Email verification flow
- Forgot/reset password flow
- Contact CRUD
- Transaction CRUD with filters, pagination, and status updates
- Dashboard summary endpoint
- Daily reminder email job for due/overdue active transactions
- Centralized JSON error handling

## Project Structure

```txt
src/
  app.js
  index.js
  constants/
  controllers/
  db/
  jobs/
  middlewares/
  models/
  routes/
  utils/
  validators/
```

## Prerequisites

- Node.js 18+
- MongoDB instance (local or cloud)
- Mailtrap account (or compatible SMTP credentials)

## Setup

1. Install dependencies:
    - `npm install`
2. Create environment file:
    - Copy `.env.example` to `.env`
3. Fill `.env` values.
4. Run development server:
    - `npm run dev`

Production run:

- `npm start`

## Environment Variables

| Variable                       | Required | Description                                           |
| ------------------------------ | -------- | ----------------------------------------------------- |
| `NODE_ENV`                     | Yes      | Use `development` locally, `production` in deployment |
| `PORT`                         | Yes      | API server port                                       |
| `MONGO_URI`                    | Yes      | MongoDB connection URI                                |
| `CORS_ORIGIN`                  | Yes      | Comma-separated allowed origins                       |
| `ACCESS_TOKEN_SECRET`          | Yes      | JWT access token signing secret                       |
| `ACCESS_TOKEN_EXPIRY`          | Yes      | Access token expiry (e.g. `1d`)                       |
| `REFRESH_TOKEN_SECRET`         | Yes      | JWT refresh token signing secret                      |
| `REFRESH_TOKEN_EXPIRY`         | Yes      | Refresh token expiry (e.g. `7d`)                      |
| `MAILTRAP_SMTP_HOST`           | Yes      | SMTP host                                             |
| `MAILTRAP_SMTP_PORT`           | Yes      | SMTP port                                             |
| `MAILTRAP_SMTP_USER`           | Yes      | SMTP username                                         |
| `MAILTRAP_SMTP_PASS`           | Yes      | SMTP password                                         |
| `FORGOT_PASSWORD_REDIRECT_URL` | Yes      | Frontend reset-password URL base                      |

## API Base URL

- Local: `http://localhost:3000`
- Base prefix: `/api/v1`

## Endpoint Summary

### Health

- `GET /api/v1/healthcheck/`

### Auth

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout` (protected)
- `GET /api/v1/auth/me` (protected)
- `GET /api/v1/auth/verify-email/:verificationToken`
- `POST /api/v1/auth/resend-verification` (protected)
- `POST /api/v1/auth/forgot-password`
- `POST /api/v1/auth/reset-password/:forgotPasswordToken`
- `POST /api/v1/auth/change-password` (protected)

### Contacts (all protected)

- `POST /api/v1/contacts/`
- `GET /api/v1/contacts/`
- `GET /api/v1/contacts/:contactId`
- `PATCH /api/v1/contacts/:contactId`
- `DELETE /api/v1/contacts/:contactId`

### Transactions (all protected)

- `POST /api/v1/transactions/`
- `GET /api/v1/transactions/`
- `GET /api/v1/transactions/:transactionId`
- `PATCH /api/v1/transactions/:transactionId`
- `DELETE /api/v1/transactions/:transactionId`
- `PATCH /api/v1/transactions/:transactionId/updatestatus`

Supported list query params (`GET /transactions`):

- `page`, `limit`, `status`, `type`, `assetType`, `contactId`, `overdue`, `search`

### Dashboard (protected)

- `GET /api/v1/dashboard/`

## Auth Notes

- Access token is read from either:
    - `accessToken` cookie, or
    - `Authorization: Bearer <token>` header
- Login now returns `User is already logged in` when a valid active session already exists.
- Inactive users are blocked with `403 User account is inactive`.

## Rate Limiting

- Global API limiter on `/api`: 300 requests / 15 minutes
- Auth limiter on sensitive auth routes: 10 requests / 15 minutes

## Error Handling

- Global error middleware is mounted after all routes in `app.js`.
- All errors return JSON.
- Stack traces are only included when `NODE_ENV=development`.
- Unknown routes return `404` JSON (`Route not found`).

## Scheduled Reminder Job

- Runs daily at **9:00 AM IST**.
- Sends reminders for:
    - Active transactions due today
    - Active overdue transactions

## Postman Resources

- Request collection files are available under:
    - `postman/collections/BorrowBox-Postman/`
