# BorrowBox — Backend Product Requirements Document

**Project:** BorrowBox  
**Document:** Backend PRD + Technical Specification  
**Stack:** Node.js, Express.js, MongoDB, Mongoose  
**Authentication:** JWT + Refresh Tokens + Email Verification  
**Notifications:** Email reminders  
**Roles:** USER, ADMIN  
**API Version:** `/api/v1`

---

## 1. Product Overview

BorrowBox is a personal lending and borrowing tracker. It lets users record things or money they lend/borrow, track the person involved, set due dates, mark transactions as returned, and receive reminder emails.

### Core Example

```text
User: Rahul
Action: LEND
Contact: Arun
Asset: Geometry Box
Due Date: 2026-10-05
Status: ACTIVE
```

On the due date:

```text
BorrowBox → Reminder Worker → Email
"Your Geometry Box is due today."
```

### Supported Asset Types

- `ITEM` — books, calculators, chargers, laptops, etc.
- `MONEY` — money that is lent or borrowed.

---

## 2. Product Goals

### Goals

1. Secure authentication.
2. Contact management.
3. Lending/borrowing CRUD.
4. Support items and money.
5. Due-date tracking.
6. Automatic reminder emails.
7. Ownership-based authorization.
8. Admin management.
9. Clean maintainable backend architecture.
10. Beginner-friendly implementation with production-oriented practices.

### Out of Scope for MVP

- Payments
- Chat
- Push notifications
- SMS
- Mobile apps
- Microservices
- Complex analytics
- Social networking
- Public profiles

---

## 3. Technology Stack

### Backend

- Node.js
- Express.js
- MongoDB
- Mongoose

### Authentication

- JWT
- Refresh tokens
- bcrypt
- Email verification
- Password reset tokens

### Validation

Recommended: `Zod`

Alternative: `Joi`

### Background Jobs

Production-oriented:

```text
Node.js → BullMQ → Redis → Worker → Email Provider
```

For the first implementation, build the API and reminder logic before introducing the queue.

---

## 4. Roles

### USER

Can:

- Register/login/logout.
- Verify email.
- Reset/change password.
- Manage own profile.
- CRUD own contacts.
- CRUD own transactions.
- Mark own transactions returned.
- CRUD own reminders.
- View own dashboard.

### ADMIN

Can:

- View users.
- View individual users.
- Activate/deactivate users.
- Delete users when appropriate.
- View system transactions.
- View reminders.
- View system statistics.
- Access admin dashboard.

Admins must never see plaintext passwords.

---

## 5. Authorization Rule

A user can only access resources they own.

For example:

```js
Transaction.findOne({
    _id: transactionId,
    user: req.user._id,
});
```

Do not trust a client-supplied `userId` for ownership.

The same rule applies to:

- Contacts
- Transactions
- Reminders

---

## 6. Authentication Architecture

Use:

```text
Short-lived Access Token
+
Longer-lived Refresh Token
```

Example:

```text
Access Token  → 15 minutes
Refresh Token → 7 days
```

Recommended refresh-token storage:

```text
HttpOnly
Secure
SameSite
```

cookies.

Refresh tokens should be revocable.

---

## 7. Authentication Flow

### Register

```http
POST /api/v1/auth/register
```

Request:

```json
{
    "name": "Rahul Kumar",
    "email": "rahul@example.com",
    "password": "StrongPassword123!"
}
```

Flow:

```text
Validate
 ↓
Check email
 ↓
Hash password
 ↓
Create user
 ↓
Create verification token
 ↓
Send verification email
```

### Email Verification

Verification tokens must:

- Expire.
- Be single-use.
- Be stored securely.
- Set `emailVerified = true` after successful verification.

### Forgot Password

```http
POST /api/v1/auth/forgot-password
```

Flow:

```text
Find user
 ↓
Generate reset token
 ↓
Store hashed token
 ↓
Set expiry
 ↓
Send email
```

### Reset Password

```http
POST /api/v1/auth/reset-password
```

Flow:

```text
Validate token
 ↓
Check expiry
 ↓
Hash new password
 ↓
Update password
 ↓
Invalidate token
```

---

## 8. Authentication Routes

| Method | Route                              | Purpose              | Auth          |
| ------ | ---------------------------------- | -------------------- | ------------- |
| POST   | `/api/v1/auth/register`            | Register             | Public        |
| POST   | `/api/v1/auth/login`               | Login                | Public        |
| POST   | `/api/v1/auth/logout`              | Logout               | Authenticated |
| POST   | `/api/v1/auth/refresh`             | Refresh access token | Refresh token |
| GET    | `/api/v1/auth/me`                  | Current user         | Authenticated |
| GET    | `/api/v1/auth/verify-email`        | Verify email         | Public        |
| POST   | `/api/v1/auth/resend-verification` | Resend verification  | Authenticated |
| POST   | `/api/v1/auth/forgot-password`     | Request reset        | Public        |
| POST   | `/api/v1/auth/reset-password`      | Reset password       | Public        |
| PATCH  | `/api/v1/auth/change-password`     | Change password      | Authenticated |

---

## 9. User Model

```text
User

_id
name
email
password
role
emailVerified
isActive
lastLoginAt
createdAt
updatedAt
```

Never store plaintext passwords.

For a production-oriented implementation, refresh tokens should preferably use a separate token/session collection.

---

## 10. User Routes

```http
GET    /api/v1/users/me
PATCH  /api/v1/users/me
DELETE /api/v1/users/me
```

Account deletion should ideally require password confirmation.

---

## 11. Contact Model

```text
Contact

_id
user
name
email
phone
notes
createdAt
updatedAt
```

The `user` field determines ownership.

### Contact CRUD

```http
POST   /api/v1/contacts
GET    /api/v1/contacts
GET    /api/v1/contacts/:contactId
PATCH  /api/v1/contacts/:contactId
DELETE /api/v1/contacts/:contactId
```

Example:

```json
{
    "name": "Arun",
    "email": "arun@example.com",
    "phone": "9876543210"
}
```

---

## 12. Transaction Model

The transaction is the core BorrowBox entity.

```text
Transaction

_id
user
contact

type
assetType

item
    name
    description

amount
currency

lentAt
dueDate

status

notes
returnedAt

createdAt
updatedAt
```

### Transaction Types

```text
LEND
BORROW
```

### Asset Types

```text
ITEM
MONEY
```

### Statuses

```text
ACTIVE
RETURNED
OVERDUE
CANCELLED
```

`OVERDUE` can be derived from the due date; background processing is still required if an overdue email must be sent.

---

## 13. Transaction Routes

| Method | Route                                        | Purpose       |
| ------ | -------------------------------------------- | ------------- |
| POST   | `/api/v1/transactions`                       | Create        |
| GET    | `/api/v1/transactions`                       | List          |
| GET    | `/api/v1/transactions/:transactionId`        | Get one       |
| PATCH  | `/api/v1/transactions/:transactionId`        | Update        |
| DELETE | `/api/v1/transactions/:transactionId`        | Delete        |
| PATCH  | `/api/v1/transactions/:transactionId/return` | Mark returned |

### Item Example

```json
{
    "contactId": "68abc123...",
    "type": "LEND",
    "assetType": "ITEM",
    "item": {
        "name": "Geometry Box",
        "description": "Camlin geometry box"
    },
    "dueDate": "2026-10-05",
    "notes": "Please return by Monday."
}
```

### Money Example

```json
{
    "contactId": "68abc123...",
    "type": "LEND",
    "assetType": "MONEY",
    "amount": 500,
    "currency": "INR",
    "dueDate": "2026-10-10"
}
```

Money validation:

```text
assetType = MONEY
→ amount required
→ amount > 0
→ currency required
```

---

## 14. Search, Filtering and Pagination

### Filters

```http
GET /api/v1/transactions?status=ACTIVE
GET /api/v1/transactions?type=LEND
GET /api/v1/transactions?assetType=MONEY
GET /api/v1/transactions?type=LEND&status=ACTIVE
```

### Search

```http
GET /api/v1/transactions?search=geometry
```

Possible search fields:

- Item name
- Contact name
- Notes

### Pagination

```http
GET /api/v1/transactions?page=1&limit=20
```

Example response:

```json
{
    "success": true,
    "data": [],
    "pagination": {
        "page": 1,
        "limit": 20,
        "total": 72,
        "totalPages": 4
    }
}
```

---

## 15. Return Workflow

```http
PATCH /api/v1/transactions/:transactionId/return
```

Flow:

```text
ACTIVE
 ↓
RETURNED
```

Set:

```text
returnedAt = current time
```

Cancel future reminders associated with the transaction.

---

## 16. Reminder System

Example:

```text
Geometry Box
 ↓
Lent to Arun
 ↓
Due October 5
 ↓
Reminder October 5 at 9:00 AM
```

### Reminder Model

```text
Reminder

_id
user
transaction

type
channel

scheduledFor
status

sentAt
attempts
lastError

createdAt
updatedAt
```

### Reminder Types

MVP:

```text
DUE_DATE
```

Future:

```text
BEFORE_DUE
OVERDUE
CUSTOM
```

### Reminder Channels

MVP:

```text
EMAIL
```

Future:

```text
IN_APP
PUSH
SMS
```

### Reminder Status

```text
PENDING
PROCESSING
SENT
FAILED
CANCELLED
```

---

## 17. Reminder Routes

```http
POST   /api/v1/reminders
GET    /api/v1/reminders
GET    /api/v1/reminders/:reminderId
PATCH  /api/v1/reminders/:reminderId
DELETE /api/v1/reminders/:reminderId
```

---

## 18. Background Reminder Architecture

Do not rely on the user opening the website.

Recommended:

```text
MongoDB
 ↓
Reminder Records
 ↓
Background Worker
 ↓
Find Due Reminders
 ↓
Send Email
 ↓
Update Status
```

Production-oriented:

```text
Node.js API
 ↓
BullMQ
 ↓
Redis
 ↓
Email Worker
 ↓
Email Provider
```

Failed jobs should support controlled retries.

---

## 19. Email System

Recommended structure:

```text
emails/
├── templates/
│   ├── verification.js
│   ├── passwordReset.js
│   ├── reminder.js
│   └── overdue.js
└── emailSender.js
```

Required templates:

1. Email verification.
2. Password reset.
3. Transaction reminder.
4. Overdue reminder.

Email HTML should not be embedded directly in controllers.

---

## 20. Dashboard API

```http
GET /api/v1/dashboard
```

Example:

```json
{
    "success": true,
    "data": {
        "summary": {
            "totalActive": 8,
            "totalReturned": 14,
            "totalOverdue": 2,
            "moneyLent": 3500,
            "moneyBorrowed": 1200
        },
        "dueToday": [],
        "recentTransactions": []
    }
}
```

Use MongoDB aggregation for summary statistics where appropriate.

---

## 21. Admin Routes

```text
GET    /api/v1/admin/dashboard

GET    /api/v1/admin/users
GET    /api/v1/admin/users/:userId
PATCH  /api/v1/admin/users/:userId/status
DELETE /api/v1/admin/users/:userId

GET    /api/v1/admin/transactions
GET    /api/v1/admin/transactions/:transactionId

GET    /api/v1/admin/reminders
```

Admin flow:

```text
Request
 ↓
authenticate
 ↓
authorize("ADMIN")
 ↓
controller
```

---

## 22. Complete Route Map

```text
/api/v1

AUTH
├── POST   /auth/register
├── POST   /auth/login
├── POST   /auth/logout
├── POST   /auth/refresh
├── GET    /auth/me
├── GET    /auth/verify-email
├── POST   /auth/resend-verification
├── POST   /auth/forgot-password
├── POST   /auth/reset-password
└── PATCH  /auth/change-password

USERS
├── GET    /users/me
├── PATCH  /users/me
└── DELETE /users/me

CONTACTS
├── POST   /contacts
├── GET    /contacts
├── GET    /contacts/:contactId
├── PATCH  /contacts/:contactId
└── DELETE /contacts/:contactId

TRANSACTIONS
├── POST   /transactions
├── GET    /transactions
├── GET    /transactions/:transactionId
├── PATCH  /transactions/:transactionId
├── DELETE /transactions/:transactionId
└── PATCH  /transactions/:transactionId/return

REMINDERS
├── POST   /reminders
├── GET    /reminders
├── GET    /reminders/:reminderId
├── PATCH  /reminders/:reminderId
└── DELETE /reminders/:reminderId

DASHBOARD
└── GET    /dashboard

ADMIN
├── GET    /admin/dashboard
├── GET    /admin/users
├── GET    /admin/users/:userId
├── PATCH  /admin/users/:userId/status
├── DELETE /admin/users/:userId
├── GET    /admin/transactions
├── GET    /admin/transactions/:transactionId
└── GET    /admin/reminders
```

---

## 23. Backend Architecture

Recommended request flow:

```text
Client
 ↓
Express Router
 ↓
Middleware
 ↓
Controller
 ↓
Service
 ↓
Model
 ↓
MongoDB
```

Authenticated flow:

```text
Client
 ↓
Router
 ↓
Authentication Middleware
 ↓
Authorization Middleware
 ↓
Validation Middleware
 ↓
Controller
 ↓
Service
 ↓
Model
 ↓
MongoDB
```

---

## 24. Project Structure

```text
borrowbox-backend/
│
├── src/
│   ├── config/
│   │   ├── db.js
│   │   ├── env.js
│   │   └── mail.js
│   │
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── user.controller.js
│   │   ├── contact.controller.js
│   │   ├── transaction.controller.js
│   │   ├── reminder.controller.js
│   │   ├── dashboard.controller.js
│   │   └── admin.controller.js
│   │
│   ├── services/
│   │   ├── auth.service.js
│   │   ├── user.service.js
│   │   ├── contact.service.js
│   │   ├── transaction.service.js
│   │   ├── reminder.service.js
│   │   ├── email.service.js
│   │   └── dashboard.service.js
│   │
│   ├── models/
│   │   ├── User.js
│   │   ├── Contact.js
│   │   ├── Transaction.js
│   │   ├── Reminder.js
│   │   └── RefreshToken.js
│   │
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── user.routes.js
│   │   ├── contact.routes.js
│   │   ├── transaction.routes.js
│   │   ├── reminder.routes.js
│   │   ├── dashboard.routes.js
│   │   └── admin.routes.js
│   │
│   ├── middleware/
│   │   ├── auth.middleware.js
│   │   ├── role.middleware.js
│   │   ├── error.middleware.js
│   │   ├── rateLimit.middleware.js
│   │   └── validation.middleware.js
│   │
│   ├── validators/
│   │   ├── auth.validator.js
│   │   ├── user.validator.js
│   │   ├── contact.validator.js
│   │   ├── transaction.validator.js
│   │   └── reminder.validator.js
│   │
│   ├── utils/
│   │   ├── jwt.js
│   │   ├── password.js
│   │   ├── token.js
│   │   ├── pagination.js
│   │   └── logger.js
│   │
│   ├── emails/
│   │   ├── templates/
│   │   │   ├── verification.js
│   │   │   ├── passwordReset.js
│   │   │   ├── reminder.js
│   │   │   └── overdue.js
│   │   └── emailSender.js
│   │
│   ├── jobs/
│   │   ├── reminder.job.js
│   │   └── email.worker.js
│   │
│   ├── constants/
│   │   ├── roles.js
│   │   ├── transaction.js
│   │   └── reminder.js
│   │
│   ├── app.js
│   └── server.js
│
├── tests/
│   ├── auth/
│   ├── transactions/
│   ├── contacts/
│   └── reminders/
│
├── .env
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## 25. Layer Responsibilities

### Route

Defines URL + HTTP method.

### Middleware

Handles:

- Authentication.
- Authorization.
- Validation.
- Rate limiting.
- Error handling.

### Controller

Handles HTTP request/response.

Keep controllers thin.

### Service

Contains business logic.

Examples:

- Does the contact belong to the user?
- Can this transaction be created?
- Should a reminder be created?
- What happens when a transaction is returned?

### Model

Defines MongoDB structure and database behavior.

---

## 26. Validation

Never trust frontend validation.

Example invalid request:

```json
{
    "amount": -999999
}
```

Backend validation must reject it.

Validate:

- Body.
- Params.
- Query.

Recommended:

```text
Zod
```

---

## 27. Standard API Responses

### Success

```json
{
    "success": true,
    "message": "Transaction created successfully",
    "data": {
        "id": "..."
    }
}
```

### Error

```json
{
    "success": false,
    "message": "Transaction not found",
    "error": {
        "code": "TRANSACTION_NOT_FOUND"
    }
}
```

---

## 28. HTTP Status Codes

| Status | Meaning               |
| ------ | --------------------- |
| 200    | OK                    |
| 201    | Created               |
| 204    | No Content            |
| 400    | Bad Request           |
| 401    | Unauthorized          |
| 403    | Forbidden             |
| 404    | Not Found             |
| 409    | Conflict              |
| 422    | Validation failure    |
| 429    | Too Many Requests     |
| 500    | Internal Server Error |

---

## 29. Security Requirements

### Passwords

Use bcrypt or another established password hashing algorithm.

### JWT

- Strong secrets.
- Short-lived access tokens.
- Refresh-token rotation/revocation strategy.

### Cookies

Refresh-token cookie should use:

```text
HttpOnly
Secure
SameSite
```

### HTTP Headers

Use Helmet.

### CORS

Allow only trusted frontend origins.

### Rate Limiting

Apply stronger limits to:

```text
/login
/register
/forgot-password
/reset-password
```

### Environment Variables

Never commit secrets.

### Database Queries

Never blindly trust user-provided MongoDB query operators.

---

## 30. Environment Variables

`.env.example`:

```env
NODE_ENV=development

PORT=5000

MONGO_URI=

JWT_ACCESS_SECRET=
JWT_ACCESS_EXPIRES_IN=15m

JWT_REFRESH_SECRET=
JWT_REFRESH_EXPIRES_IN=7d

CLIENT_URL=

MAIL_HOST=
MAIL_PORT=
MAIL_USER=
MAIL_PASSWORD=
MAIL_FROM=

REDIS_URL=
```

Never commit the real `.env`.

---

## 31. Error Handling

Use one global error middleware.

```text
Controller
 ↓
throw error
 ↓
Global Error Middleware
 ↓
Standard JSON response
```

Avoid duplicating error-handling logic across every controller.

---

## 32. Logging

Log:

- Requests.
- Errors.
- Authentication events.
- Background job events.
- Email failures.
- Important system events.

Recommended structured logger:

```text
Pino
```

Alternative:

```text
Winston
```

Never log passwords, refresh tokens, reset tokens, or other secrets.

---

## 33. Database Indexes

Common query fields:

- `user`
- `dueDate`
- `status`
- `contact`
- `createdAt`

Potential indexes:

```text
Transaction:
    user + createdAt
    user + dueDate
    user + status
```

Do not index every field. Indexes have storage and write costs.

---

## 34. Business Rules

1. Users can access only their own contacts.
2. Users can access only their own transactions.
3. A transaction must reference a contact owned by the same user.
4. Returned transactions should not normally become active again without an explicit rule.
5. Deleting/cancelling a transaction cancels future reminders.
6. Cancelled transactions do not trigger reminders.
7. Reminder sending should support controlled retries.
8. Money transactions require a positive amount and currency.
9. Item transactions require item information.
10. Inactive users cannot perform normal authenticated operations.
11. Email verification should be required for sensitive functionality according to the final product policy.
12. Password reset tokens expire and become invalid after use.

---

## 35. Transaction Lifecycle

```text
             ┌─────────────┐
             │   ACTIVE    │
             └──────┬──────┘
                    │
          ┌─────────┴─────────┐
          ↓                   ↓
     RETURNED              OVERDUE
```

Cancellation:

```text
ACTIVE
   ↓
CANCELLED
```

---

## 36. Reminder Lifecycle

```text
PENDING
   ↓
PROCESSING
   ↓
SENT
```

Failure:

```text
PROCESSING
   ↓
FAILED
   ↓
RETRY
```

Cancellation:

```text
PENDING
   ↓
CANCELLED
```

---

## 37. Database Relationship

```text
USER
 │
 ├── CONTACTS
 │
 ├── TRANSACTIONS
 │       │
 │       └── CONTACT
 │
 └── REMINDERS
         │
         └── TRANSACTION
```

---

## 38. Development Phases

### Phase 1 — Project Setup

Build:

- Node.js setup.
- Express setup.
- MongoDB connection.
- Mongoose.
- dotenv.
- ES modules.
- Basic folder structure.
- Health endpoint.

```http
GET /api/v1/health
```

### Phase 2 — Authentication

Build:

- User model.
- Register.
- Password hashing.
- Login.
- JWT.
- Authentication middleware.
- Protected route.
- Logout.
- Refresh-token system.
- `/me`.

### Phase 3 — Email Authentication

Build:

- Email verification.
- Resend verification.
- Forgot password.
- Reset password.
- Change password.

### Phase 4 — Contacts

Complete CRUD:

```text
POST
GET
GET/:id
PATCH/:id
DELETE/:id
```

### Phase 5 — Transactions

Build:

- Create.
- Read.
- Update.
- Delete.
- Mark returned.
- Search.
- Filtering.
- Pagination.
- Ownership authorization.

### Phase 6 — Dashboard

Build:

```http
GET /api/v1/dashboard
```

Include:

- Active.
- Returned.
- Overdue.
- Money lent.
- Money borrowed.
- Due today.
- Recent transactions.

### Phase 7 — Reminders

Build:

- Reminder model.
- Reminder CRUD.
- Email service.
- Reminder email.
- Background processing.

Then introduce:

```text
BullMQ
Redis
```

### Phase 8 — Admin

Build:

- Admin role.
- Role middleware.
- Admin dashboard.
- User management.
- Transaction monitoring.
- Reminder monitoring.

### Phase 9 — Production Hardening

Build:

- Validation.
- Rate limiting.
- Helmet.
- CORS.
- Logging.
- Database indexes.
- Error handling.
- Automated tests.
- API documentation.
- Security review.
- Environment management.

---

## 39. End-to-End Example

### 1. Register

```http
POST /api/v1/auth/register
```

### 2. Verify Email

```text
Email
 ↓
Verification Link
 ↓
Backend
 ↓
emailVerified = true
```

### 3. Login

```http
POST /api/v1/auth/login
```

### 4. Create Contact

```http
POST /api/v1/contacts
```

```json
{
    "name": "Arun",
    "email": "arun@example.com"
}
```

### 5. Create Transaction

```http
POST /api/v1/transactions
```

```json
{
    "contactId": "abc123",
    "type": "LEND",
    "assetType": "ITEM",
    "item": {
        "name": "Geometry Box"
    },
    "dueDate": "2026-10-05"
}
```

### 6. Create Reminder

```http
POST /api/v1/reminders
```

```json
{
    "transactionId": "transaction123",
    "scheduledFor": "2026-10-05T09:00:00Z",
    "channel": "EMAIL"
}
```

### 7. Worker Sends Email

```text
Reminder
 ↓
Worker
 ↓
Email
 ↓
Reminder.status = SENT
```

### 8. Item Returned

```http
PATCH /api/v1/transactions/:transactionId/return
```

Result:

```text
ACTIVE
 ↓
RETURNED
```

Future reminders are cancelled.

---

## 40. Final Implementation Order

Use this as the development checklist:

```text
01. Node + Express setup
02. MongoDB connection
03. Health route
04. User model
05. Register
06. Password hashing
07. Login
08. JWT authentication
09. Protected route
10. Logout
11. Refresh-token system
12. Email verification
13. Forgot password
14. Reset password
15. Change password
16. Contact model
17. Contact CRUD
18. Transaction model
19. Transaction CRUD
20. Ownership authorization
21. Return transaction
22. Search/filter
23. Pagination
24. Dashboard
25. Reminder model
26. Email service
27. Reminder worker
28. Admin role
29. Admin APIs
30. Automated tests
31. Security hardening
32. API documentation
```

---

## 41. Beginner Principle

Do not copy a huge production backend from AI and try to understand it afterward.

Build BorrowBox incrementally:

```text
Express
 ↓
MongoDB
 ↓
Models
 ↓
CRUD
 ↓
Authentication
 ↓
Authorization
 ↓
Email
 ↓
Background Jobs
 ↓
Testing
 ↓
Production Hardening
```

The goal is not only to make BorrowBox work.

The goal is to understand why each layer exists and how the complete backend works.
