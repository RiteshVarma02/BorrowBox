# BorrowBox — Frontend Product Requirements Document

**Project:** BorrowBox
**Document:** Frontend PRD + Technical Guide + Learning Notes
**Status:** v1.0 shipped  
**Stack:** React 19, Vite 8, React Router v8, Axios, TanStack Query v5, Tailwind CSS v4
**Talks to:** BorrowBox backend at `/api/v1` (see `BorrowBox_Backend_PRD.md`)
**Auth model:** HttpOnly cookies set by the backend (access + refresh), auto-refresh on `401`

---

## Implementation Status (v1.0, November 2026)

Everything in this PRD is implemented in [`frontend/`](../frontend). The shipped code differs from the boilerplate below in a few deliberate ways:

| Topic                     | Boilerplate in this doc         | Shipped code                                                                                |
| ------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------- |
| Comments                  | Teaching comments on every line | Production comments only (the _why_, not the _what_)                                        |
| Routes                    | Eager imports                   | Lazy-loaded pages (one chunk per page)                                                      |
| Overdue                   | `dueDate < now`                 | `dueDate < start of today` (matches the backend)                                            |
| Login / refresh responses | Tokens in the JSON body         | Tokens only in HttpOnly cookies                                                             |
| Deployment                | Not covered                     | `vercel.json` proxy + SPA fallback + security headers |

Use the boilerplate here to learn the patterns; read `frontend/src` for the final version.

---

## 0. How to Use This Document

This is both a spec and a guide. Sections 1–8 explain **what** to build and **how the pieces connect**. Section 9 contains **boilerplate**: read it, understand it, then type it yourself. Don't copy-paste it. Sections 10–14 cover each page, how the app scales, and the build order.

Rule for yourself: **don't move to the next phase until you can explain the current one out loud.**

---

## 1. Product Overview

The frontend is the UI for BorrowBox, a personal lend/borrow tracker. A user can:

- Register, verify their email, log in, log out, reset and change their password.
- Manage contacts (people they lend to or borrow from).
- Create transactions (an **item** or **money**, **lent** or **borrowed**) with due dates.
- Filter, search and paginate transactions, and mark them returned.
- See a dashboard: active/returned/overdue counts, money lent/borrowed, due today, recent activity.

### Goals

1. Every backend feature that exists today has a usable screen.
2. Auth "just works": refresh happens silently, and an expired session sends you to login.
3. Every data screen handles **loading**, **error** and **empty** states.
4. A folder structure where adding a new feature means adding files, not editing many old ones.
5. You understand every line.

### Out of Scope (MVP)

- Admin panel (backend doesn't have admin routes yet)
- Reminders CRUD UI (backend uses a cron job, no reminder routes)
- Profile editing / avatar upload (no backend route)
- Dark mode, i18n, PWA, tests (add later)
- Deployment (separate phase)

---

## 2. Repository Layout Decision

Use a **monorepo**: one git repo, two apps.

```text
BorrowBox/
├── backend/                  ← everything that exists today
│   ├── src/
│   ├── public/
│   ├── .env                  (never committed)
│   ├── .env.example
│   ├── .prettierrc
│   ├── .prettierignore
│   ├── package.json
│   └── package-lock.json
├── frontend/                 ← new Vite + React app
│   ├── src/
│   ├── .env                  (never committed)
│   ├── .env.example
│   ├── vite.config.js
│   └── package.json
├── docs/
│   ├── BorrowBox_Backend_PRD.md
│   └── BorrowBox_Frontend_PRD.md
├── postman/                  (can stay at root)
├── .postman/
├── .gitignore                (root; `node_modules/` and `.env` match in every folder)
└── README.md                 (short: what the project is + how to run both apps)
```

**Why:** each app has its own `package.json`, its own `node_modules` and its own `npm run dev`. You run them in **two terminals**. Later each can be deployed to a different host.

### Moving the backend (do it once, carefully)

```bash
# 0. Commit or stash your current work first so the move is a clean commit
git status

# 1. Move tracked files (git mv keeps history)
mkdir backend docs
git mv src package.json package-lock.json .env.example .prettierrc .prettierignore backend/
git mv BorrowBox_Backend_PRD.md docs/
# (put this file, BorrowBox_Frontend_PRD.md, in docs/ too)

# 2. Move untracked things by hand
mv .env backend/.env
mv public backend/ 2>/dev/null
rm -rf node_modules          # then reinstall inside backend/
cd backend && npm install && npm run dev   # verify it still starts

# 3. Commit
cd .. && git add -A && git commit -m "Move backend into backend/ folder"
```

`express.static("public")` and `dotenv.config({ path: "./.env" })` resolve relative to the **folder you run npm from**, so always run the backend from inside `backend/`.

---

## 3. Technology Stack (and why)

| Concern       | Choice                               | Why                                                                                             |
| ------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------- |
| Build tool    | **Vite**                             | Fast dev server, simple config, has a **proxy** that fixes cookie/CORS issues in dev            |
| UI            | **React 19** (JavaScript)            | Same language as your backend. Learn TypeScript after this works                                |
| Routing       | **React Router v8** (same API as v7) | Industry standard; nested routes + layouts + route guards                                       |
| HTTP          | **Axios**                            | Interceptors (needed for auto-refresh), `withCredentials`, cleaner errors than `fetch`          |
| Server state  | **TanStack Query v5**                | Caching, loading/error state, refetch, invalidation. Replaces hand-written `useEffect` fetching |
| Client state  | **React Context**                    | Only for **auth** (who is logged in). Everything else is server state or local `useState`       |
| Styling       | **Tailwind CSS v4**                  | Fast to build with, no CSS file per component. (Plain CSS is fine too.)                         |
| Toasts        | `react-hot-toast`                    | "Contact created" style feedback (optional)                                                     |
| Forms (later) | `react-hook-form` + `zod`            | Once you've written a few forms by hand and feel the pain                                       |

### The two kinds of state

This idea will save you a lot of confusion:

- **Server state**: data that lives in MongoDB (contacts, transactions, dashboard). The frontend only holds a **cached copy**. → **TanStack Query** owns it.
- **Client state**: data that only exists in the browser (is a modal open, what's typed in an input, who is logged in). → **`useState`**, or **Context** if many components need it.

Beginners put everything in Context. Don't. Context is only for auth here.

---

## 4. The Mental Model: How a Click Becomes Data

Every data feature follows the same 5-layer path. Once you see it, every page looks the same.

```text
┌──────────────────────────────────────────────────────────────────────┐
│ 1. PAGE / COMPONENT    ContactsPage.jsx                              │
│    "I need contacts"   const { data, isPending } = useContacts()     │
└───────────────┬──────────────────────────────────────────────────────┘
                ↓
┌──────────────────────────────────────────────────────────────────────┐
│ 2. HOOK (TanStack Query)   contacts.hooks.js                         │
│    caching, loading/error  useQuery({ queryKey, queryFn })           │
└───────────────┬──────────────────────────────────────────────────────┘
                ↓
┌──────────────────────────────────────────────────────────────────────┐
│ 3. SERVICE (API function)  contacts.api.js                           │
│    knows URLs + shapes     api.get("/contacts").then(r => r.data.data)│
└───────────────┬──────────────────────────────────────────────────────┘
                ↓
┌──────────────────────────────────────────────────────────────────────┐
│ 4. AXIOS INSTANCE          api/axios.js                              │
│    baseURL, cookies,       withCredentials + 401 → refresh → retry   │
│    interceptors                                                      │
└───────────────┬──────────────────────────────────────────────────────┘
                ↓  HTTP  (browser attaches accessToken cookie automatically)
┌──────────────────────────────────────────────────────────────────────┐
│ 5. BACKEND   Router → verifyJWT → validator → controller → MongoDB   │
└──────────────────────────────────────────────────────────────────────┘
```

Each layer has **one job**:

| Layer   | Knows about                           | Does NOT know about   |
| ------- | ------------------------------------- | --------------------- |
| Page    | What to render, user interactions     | URLs, axios, tokens   |
| Hook    | Cache keys, when to refetch           | JSX, URLs             |
| Service | Endpoint URLs, request/response shape | React (it's plain JS) |
| Axios   | Base URL, cookies, refresh logic      | Any specific feature  |

Backend comparison: **Page ≈ route**, **Hook ≈ middleware/caching**, **Service ≈ controller**, **Axios instance ≈ `app.js` config**.

### Where Router and Context fit

```text
main.jsx
 └── App.jsx
      └── <QueryClientProvider>      ← makes useQuery work everywhere
           └── <AuthProvider>        ← holds `user`, `login()`, `logout()`
                └── <RouterProvider> ← picks which page to show from the URL
                     ├── PublicOnlyRoute → AuthLayout → LoginPage / RegisterPage ...
                     └── ProtectedRoute  → AppLayout  → DashboardPage / ContactsPage ...
```

- **Providers** wrap the app so that **any** component below can read from them (`useAuth()`, `useQuery()`).
- **Router** reads the URL and renders the matching route. **Layouts** render the shared parts (navbar, sidebar) once and use `<Outlet />` as a slot where the child page goes.
- **Route guards** (`ProtectedRoute`) are components that check `useAuth()` and either render `<Outlet />` or redirect with `<Navigate />`.

---

## 5. Backend Contract Cheat Sheet

What the frontend needs to know about **your** backend.

### 5.1 Response envelope

Every success response (`APIResponse`):

```json
{ "statusCode": 200, "data": { ... }, "message": "…", "success": true }
```

Axios puts the HTTP body in `response.data`, so the payload is at **`response.data.data`**. Service functions unwrap it so pages never see this.

Every error response (`errorHandler`):

```json
{
    "success": false,
    "message": "Received Data is not valid!",
    "errors": [{ "email": "Email is invalid!" }]
}
```

- `422` = validation failed; `errors` is an **array of one-key objects**, `{ field: message }`.
- Axios **throws** for any status ≥ 400. The body is at `error.response.data`.

### 5.2 Endpoints the frontend uses

| Feature      | Method | Path                             | Body / Query                                                 | Unwrapped `data`                            |
| ------------ | ------ | -------------------------------- | ------------------------------------------------------------ | ------------------------------------------- |
| Register     | POST   | `/auth/register`                 | `{ fullName, email, password }`                              | `{ user }`                                  |
| Login        | POST   | `/auth/login`                    | `{ email, password }`                                        | `{ user }` (tokens only in cookies)         |
| Logout       | POST   | `/auth/logout`                   | –                                                            | `{}`                                        |
| Refresh      | POST   | `/auth/refresh`                  | – (cookie)                                                   | `{}` (new cookies set)                      |
| Me           | GET    | `/auth/me`                       | –                                                            | `{ user }`                                  |
| Verify email | GET    | `/auth/verify-email/:token`      | –                                                            | `{ isEmailVerified }`                       |
| Resend verif | POST   | `/auth/resend-verification`      | –                                                            | `{}`                                        |
| Forgot pw    | POST   | `/auth/forgot-password`          | `{ email }`                                                  | `{}`                                        |
| Reset pw     | POST   | `/auth/reset-password/:token`    | `{ newPassword }`                                            | `{}`                                        |
| Change pw    | POST   | `/auth/change-password`          | `{ oldPassword, newPassword }`                               | `{}`                                        |
| Dashboard    | GET    | `/dashboard`                     | –                                                            | `{ summary, dueToday, recentTransactions }` |
| Contacts     | GET    | `/contacts`                      | –                                                            | `Contact[]` (sorted by name)                |
| Contact      | POST   | `/contacts`                      | `{ name, email?, phone?, notes? }`                           | `Contact`                                   |
|              | GET    | `/contacts/:id`                  | –                                                            | `Contact`                                   |
|              | PATCH  | `/contacts/:id`                  | any of `{ name, email, phone, notes }`                       | `Contact`                                   |
|              | DELETE | `/contacts/:id`                  | –                                                            | `{}` (or `409` if it has transactions)      |
| Transactions | GET    | `/transactions`                  | `?page&limit&status&type&assetType&contactId&overdue&search` | `{ data: Transaction[], pagination }`       |
| Transaction  | POST   | `/transactions`                  | see 5.4                                                      | `Transaction`                               |
|              | GET    | `/transactions/:id`              | –                                                            | `Transaction` (contact populated)           |
|              | PATCH  | `/transactions/:id`              | partial                                                      | `Transaction` (`409` if returned)           |
|              | DELETE | `/transactions/:id`              | –                                                            | `{}`                                        |
| Status       | PATCH  | `/transactions/:id/updatestatus` | `{ transactionStatus }`                                      | `Transaction`                               |

### 5.3 Enum values (lowercase!)

Mirror `backend/src/constants/constants.js` in `frontend/src/lib/constants.js`:

```text
type:       "lend" | "borrow"
assetType:  "item" | "money"
status:     "active" | "returned" | "overdue" | "cancelled"
```

### 5.4 Transaction create payloads

```json
{
    "contactId": "…",
    "type": "lend",
    "assetType": "item",
    "item": { "name": "Geometry Box", "description": "Camlin" },
    "dueDate": "2026-12-05",
    "notes": "Return by Monday"
}
```

```json
{
    "contactId": "…",
    "type": "borrow",
    "assetType": "money",
    "amount": 500,
    "currency": "INR",
    "dueDate": "2026-12-10"
}
```

### 5.5 Gotchas to handle in the UI

1. **List transactions is double-nested**: `response.data.data.data` is the array, `response.data.data.pagination` the meta. The service returns `{ data, pagination }`.
2. **Overdue is derived**: the backend never writes `status: "overdue"`. Show an "Overdue" badge when `status === "active"` and `dueDate` is before the start of today (an item due today is not overdue). Use the `?overdue=true` filter for the list.
3. **Populated contact**: in transactions, `contact` is an object `{ _id, name, email, phone }`, not an id.
4. **Don't send empty strings as query params**: `?status=` fails the backend validator (`isIn`). Strip empty values (see `cleanParams` in 9.4).
5. **Rate limit**: login/register/forgot allow **10 requests per 15 min**. While testing you'll hit `429`, so show its `message`.
6. **Login always issues fresh tokens**, even if a session already exists, so a lost cookie or second device never blocks login.
7. **Change password is `POST`**, not `PATCH`.

---

## 6. Backend Changes Needed for the Frontend

> ✅ **All done in v1.0.** Kept here for reference.

Make these in the backend **before or during** Phase 2:

| #   | Change                                                                                                                                | Where                                            | Why                                                                                                                                                     |
| --- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Fix CORS port typo `5713` → `5173`                                                                                                    | `.env`, `.env.example`, `app.js` default         | Vite runs on **5173**. Required when you stop using the proxy (deployment)                                                                              |
| 2   | Add `CLIENT_URL=http://localhost:5173` and make the verification email link `${process.env.CLIENT_URL}/verify-email/${unhashedToken}` | `.env`, `auth.controller.js` (register + resend) | Today the link opens raw JSON from the API. It should open a **frontend page** that calls the API                                                       |
| 3   | `FORGOT_PASSWORD_REDIRECT_URL=http://localhost:5173/reset-password`                                                                   | `.env`                                           | The reset link must open the frontend's reset page                                                                                                      |
| 4   | **Bug:** `user.isPasswordCorrect(oldPassword)` is missing `await`                                                                     | `changeCurrentPassword`                          | A Promise is always truthy, so **any** old password is accepted                                                                                         |
| 5   | **Bug:** `sleep(1000)` is not defined                                                                                                 | `jobs/reminder.job.js`                           | Throws after each email, so `reminderSent` is never set and the same reminders are re-sent every day. Use `await new Promise(r => setTimeout(r, 1000))` |
| 6   | (Dev only) Set `ACCESS_TOKEN_EXPIRY=1m` temporarily                                                                                   | `.env`                                           | Lets you actually watch the refresh interceptor work                                                                                                    |

---

## 7. Project Setup

```bash
# from the repo root
npm create vite@latest frontend -- --template react
cd frontend
npm install
npm install react-router axios @tanstack/react-query
npm install -D tailwindcss @tailwindcss/vite
npm install react-hot-toast            # optional
npm install -D @tanstack/react-query-devtools   # optional, very useful for learning
npm run dev                            # http://localhost:5173
```

Delete the demo content in `App.jsx` / `App.css` and start clean.

### 7.1 `vite.config.js` — the dev proxy

```js
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
    plugins: [react(), tailwindcss()],
    server: {
        port: 5173,
        proxy: {
            // Any request to http://localhost:5173/api/... is forwarded to the backend
            "/api": {
                target: "http://localhost:3000",
                changeOrigin: true,
            },
        },
    },
});
```

**Why a proxy?** The browser thinks it's talking to `localhost:5173` only, so the API is **same-origin**. That means no CORS errors and no cookie `SameSite` problems in development. You deal with cross-origin cookies once, at deployment.

### 7.2 `.env` / `.env.example`

```env
VITE_API_BASE_URL=/api/v1
```

- Only variables starting with **`VITE_`** reach the browser. Read them with `import.meta.env.VITE_API_BASE_URL`.
- **Never put secrets in frontend env.** Everything in the frontend bundle is public.
- Restart `npm run dev` after editing `.env`.

### 7.3 `src/index.css`

```css
@import "tailwindcss";
```

### Running both apps

```text
Terminal 1:  cd backend  && npm run dev   → http://localhost:3000
Terminal 2:  cd frontend && npm run dev   → http://localhost:5173   ← open this one
```

---

## 8. Folder Structure (feature-based)

```text
frontend/src/
├── main.jsx                  # Entry: mounts <App/> into index.html
├── App.jsx                   # Providers only (Query, Auth, Router)
├── router.jsx                # ALL routes in one place: the "map" of the app
├── index.css
│
├── api/
│   └── axios.js              # The ONE axios instance + refresh interceptor
│
├── lib/                      # Plain JS helpers, no React
│   ├── constants.js          # Enums mirrored from backend
│   ├── errors.js             # getErrorMessage, getFieldErrors
│   ├── format.js             # formatDate, formatMoney, isOverdue
│   └── queryClient.js        # The TanStack QueryClient instance
│
├── components/               # Shared, dumb UI used by many features
│   ├── ui/
│   │   ├── Button.jsx
│   │   ├── Input.jsx
│   │   ├── Select.jsx
│   │   ├── Spinner.jsx
│   │   ├── ErrorMessage.jsx
│   │   └── EmptyState.jsx
│   └── Pagination.jsx
│
├── layouts/
│   ├── AuthLayout.jsx        # Centered card for login/register/etc.
│   └── AppLayout.jsx         # Navbar + sidebar + <Outlet/> for logged-in pages
│
├── routes/                   # Route guards
│   ├── ProtectedRoute.jsx    # Not logged in → /login
│   └── PublicOnlyRoute.jsx   # Logged in → /dashboard
│
├── features/                 # ⭐ One folder per backend resource
│   ├── auth/
│   │   ├── auth.api.js       # Service: login, register, me, logout, …
│   │   ├── AuthContext.jsx   # AuthProvider: holds `user`
│   │   ├── useAuth.js        # Hook to read AuthContext
│   │   └── pages/
│   │       ├── LoginPage.jsx
│   │       ├── RegisterPage.jsx
│   │       ├── VerifyEmailPage.jsx
│   │       ├── ForgotPasswordPage.jsx
│   │       ├── ResetPasswordPage.jsx
│   │       └── SettingsPage.jsx      # change password, resend verification
│   │
│   ├── dashboard/
│   │   ├── dashboard.api.js
│   │   ├── dashboard.hooks.js
│   │   ├── DashboardPage.jsx
│   │   └── components/
│   │       ├── SummaryCards.jsx
│   │       └── TransactionMiniList.jsx
│   │
│   ├── contacts/
│   │   ├── contacts.api.js
│   │   ├── contacts.hooks.js
│   │   ├── ContactsPage.jsx
│   │   └── components/
│   │       ├── ContactForm.jsx
│   │       └── ContactRow.jsx
│   │
│   └── transactions/
│       ├── transactions.api.js
│       ├── transactions.hooks.js
│       ├── pages/
│       │   ├── TransactionsPage.jsx
│       │   ├── NewTransactionPage.jsx
│       │   ├── EditTransactionPage.jsx
│       │   └── TransactionDetailPage.jsx
│       └── components/
│           ├── TransactionForm.jsx
│           ├── TransactionFilters.jsx
│           ├── TransactionRow.jsx
│           └── StatusBadge.jsx
│
└── pages/
    └── NotFoundPage.jsx
```

**Why feature folders?** Everything about contacts lives in `features/contacts/`. To delete or change a feature you touch one folder. The alternative (all pages in `pages/`, all hooks in `hooks/`) scatters one feature across 5 folders and gets messy fast.

**Import rule:** `features/*` may import from `api/`, `lib/` and `components/`. Shared folders **never** import from `features/`. Features import from each other rarely (e.g. `TransactionForm` uses `useContacts()`), and that's fine.

---

## 9. Boilerplate (read → understand → retype)

### 9.1 `src/main.jsx`

```jsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./index.css";

createRoot(document.getElementById("root")).render(
    <StrictMode>
        <App />
    </StrictMode>,
);
```

> In development, `StrictMode` runs effects **twice** on purpose. If you see `/auth/me` called twice in the Network tab, that's why. It's not a bug.

### 9.2 `src/App.jsx`: only providers

```jsx
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { RouterProvider } from "react-router/dom";
import { Toaster } from "react-hot-toast";
import { queryClient } from "./lib/queryClient";
import { AuthProvider } from "./features/auth/AuthContext";
import { router } from "./router";

export default function App() {
    return (
        <QueryClientProvider client={queryClient}>
            <AuthProvider>
                <RouterProvider router={router} />
                <Toaster position="top-right" />
            </AuthProvider>
            <ReactQueryDevtools initialIsOpen={false} />
        </QueryClientProvider>
    );
}
```

**Order matters:** `AuthProvider` is outside the router, so every route can call `useAuth()`. `QueryClientProvider` is outermost so `AuthProvider` can clear the cache on logout.

### 9.3 `src/lib/queryClient.js`

```js
import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 30_000, // data is "fresh" for 30s → no refetch on every mount
            retry: 1, // retry failed requests once
            refetchOnWindowFocus: false, // turn on later if you like
        },
    },
});
```

### 9.4 `src/api/axios.js`: the most important file

```js
import axios from "axios";

export const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL, // "/api/v1"
    withCredentials: true, // send + receive cookies (accessToken, refreshToken)
    headers: { "Content-Type": "application/json" },
});

// ---- Let AuthContext know when the session is truly dead ----
let onAuthFailure = () => {};
export const setOnAuthFailure = (fn) => {
    onAuthFailure = fn;
};

// Requests that must NEVER trigger a refresh attempt
const NO_REFRESH_URLS = ["/auth/login", "/auth/register", "/auth/refresh"];

// One shared refresh promise → if 5 requests fail at once, we refresh ONCE
let refreshPromise = null;

api.interceptors.response.use(
    (response) => response, // 2xx → pass through untouched

    async (error) => {
        const original = error.config;
        const status = error.response?.status;
        const skip = NO_REFRESH_URLS.some((url) =>
            original?.url?.includes(url),
        );

        // Not a 401, already retried, or an auth endpoint → give up, let caller handle it
        if (status !== 401 || original?._retry || skip) {
            return Promise.reject(error);
        }

        original._retry = true; // mark so we never loop forever

        try {
            refreshPromise ??= api.post("/auth/refresh").finally(() => {
                refreshPromise = null;
            });
            await refreshPromise; // backend sets fresh cookies
            return api(original); // replay the original request
        } catch (refreshError) {
            onAuthFailure(); // refresh token is dead → log out in the UI
            return Promise.reject(refreshError);
        }
    },
);

// Remove "", null, undefined so the backend validators don't reject them
export const cleanParams = (params = {}) =>
    Object.fromEntries(
        Object.entries(params).filter(
            ([, v]) => v !== "" && v !== null && v !== undefined,
        ),
    );
```

**Why no `localStorage` token?** Your backend already sets **HttpOnly** cookies. JavaScript **can't read** HttpOnly cookies, which protects them from XSS. The browser attaches them to every request automatically (because of `withCredentials` + same origin). So the frontend **never touches tokens**. It only asks "who am I?" via `/auth/me`.

### 9.5 `src/lib/errors.js`

```js
export function getErrorMessage(error, fallback = "Something went wrong") {
    return error?.response?.data?.message ?? error?.message ?? fallback;
}

// Backend sends errors: [{ email: "Email is invalid!" }, { password: "..." }]
// → { email: "Email is invalid!", password: "..." }
export function getFieldErrors(error) {
    const list = error?.response?.data?.errors ?? [];
    return Object.assign({}, ...list);
}
```

### 9.6 `src/lib/constants.js` and `format.js`

```js
// constants.js
export const TransactionTypes = { LEND: "lend", BORROW: "borrow" };
export const AssetTypes = { ITEM: "item", MONEY: "money" };
export const TransactionStatus = {
    ACTIVE: "active",
    RETURNED: "returned",
    OVERDUE: "overdue",
    CANCELLED: "cancelled",
};
```

```js
// format.js
export const formatDate = (d) =>
    d
        ? new Date(d).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
          })
        : "—";

export const formatMoney = (amount, currency = "INR") =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(
        amount ?? 0,
    );

export const isOverdue = (t) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return t.status === "active" && t.dueDate && new Date(t.dueDate) < today;
};

export const describeAsset = (t) =>
    t.assetType === "item" ? t.item?.name : formatMoney(t.amount, t.currency);
```

### 9.7 Auth feature

#### `features/auth/auth.api.js`: service (plain JS, no React)

```js
import { api } from "../../api/axios";

export const authApi = {
    me: () => api.get("/auth/me").then((r) => r.data.data.user),
    login: (credentials) =>
        api.post("/auth/login", credentials).then((r) => r.data.data.user),
    register: (payload) =>
        api.post("/auth/register", payload).then((r) => r.data.data.user),
    logout: () => api.post("/auth/logout"),
    verifyEmail: (token) => api.get(`/auth/verify-email/${token}`),
    resendVerification: () => api.post("/auth/resend-verification"),
    forgotPassword: (email) => api.post("/auth/forgot-password", { email }),
    resetPassword: (token, newPassword) =>
        api.post(`/auth/reset-password/${token}`, { newPassword }),
    changePassword: (payload) => api.post("/auth/change-password", payload),
};
```

#### `features/auth/AuthContext.jsx`

```jsx
import {
    createContext,
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";
import { authApi } from "./auth.api";
import { setOnAuthFailure } from "../../api/axios";
import { queryClient } from "../../lib/queryClient";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true); // true until we know who you are

    // Runs ONCE when the app loads: "am I already logged in?" (cookie may exist)
    useEffect(() => {
        setOnAuthFailure(() => {
            setUser(null);
            queryClient.clear();
        });

        authApi
            .me()
            .then(setUser)
            .catch(() => setUser(null))
            .finally(() => setIsLoading(false));
    }, []);

    const login = useCallback(async (credentials) => {
        const loggedInUser = await authApi.login(credentials); // throws on error → page shows it
        setUser(loggedInUser);
        return loggedInUser;
    }, []);

    const logout = useCallback(async () => {
        try {
            await authApi.logout();
        } finally {
            setUser(null); // even if the request failed, log out locally
            queryClient.clear(); // don't leak user A's cached data to user B
        }
    }, []);

    const refreshUser = useCallback(async () => {
        setUser(await authApi.me()); // e.g. after email verification
    }, []);

    const value = useMemo(
        () => ({
            user,
            isLoading,
            isAuthenticated: !!user,
            login,
            logout,
            refreshUser,
        }),
        [user, isLoading, login, logout, refreshUser],
    );

    return (
        <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    );
}
```

#### `features/auth/useAuth.js`

```js
import { useContext } from "react";
import { AuthContext } from "./AuthContext";

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
    return ctx;
}
```

**What Context really is:** a way to pass a value to **any depth** of components without passing props through every level. `AuthProvider` puts `{ user, login, logout }` "in the air", and any component calls `useAuth()` to grab it. When `user` changes, every component using `useAuth()` re-renders.

### 9.8 Route guards

#### `routes/ProtectedRoute.jsx`

```jsx
import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../features/auth/useAuth";
import Spinner from "../components/ui/Spinner";

export default function ProtectedRoute() {
    const { user, isLoading } = useAuth();
    const location = useLocation();

    if (isLoading) return <Spinner fullPage />; // still asking /auth/me, so don't redirect yet!
    if (!user)
        return <Navigate to="/login" replace state={{ from: location }} />;
    return <Outlet />; // render the child route
}
```

#### `routes/PublicOnlyRoute.jsx`

```jsx
import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../features/auth/useAuth";
import Spinner from "../components/ui/Spinner";

export default function PublicOnlyRoute() {
    const { user, isLoading } = useAuth();
    const location = useLocation();

    if (isLoading) return <Spinner fullPage />;
    if (user)
        return (
            <Navigate
                to={location.state?.from?.pathname ?? "/dashboard"}
                replace
            />
        );
    return <Outlet />;
}
```

> **Why `isLoading` matters:** on page refresh, `user` starts as `null` for a split second while `/auth/me` is in flight. Without the loading check, every refresh would kick you to `/login`. This is the #1 beginner auth bug.

### 9.9 `src/router.jsx`: the map of the app

```jsx
import { createBrowserRouter, Navigate } from "react-router";
import ProtectedRoute from "./routes/ProtectedRoute";
import PublicOnlyRoute from "./routes/PublicOnlyRoute";
import AuthLayout from "./layouts/AuthLayout";
import AppLayout from "./layouts/AppLayout";
import LoginPage from "./features/auth/pages/LoginPage";
import RegisterPage from "./features/auth/pages/RegisterPage";
import ForgotPasswordPage from "./features/auth/pages/ForgotPasswordPage";
import ResetPasswordPage from "./features/auth/pages/ResetPasswordPage";
import VerifyEmailPage from "./features/auth/pages/VerifyEmailPage";
import SettingsPage from "./features/auth/pages/SettingsPage";
import DashboardPage from "./features/dashboard/DashboardPage";
import ContactsPage from "./features/contacts/ContactsPage";
import TransactionsPage from "./features/transactions/pages/TransactionsPage";
import NewTransactionPage from "./features/transactions/pages/NewTransactionPage";
import EditTransactionPage from "./features/transactions/pages/EditTransactionPage";
import TransactionDetailPage from "./features/transactions/pages/TransactionDetailPage";
import NotFoundPage from "./pages/NotFoundPage";

export const router = createBrowserRouter([
    // Logged-OUT only
    {
        element: <PublicOnlyRoute />,
        children: [
            {
                element: <AuthLayout />,
                children: [
                    { path: "/login", element: <LoginPage /> },
                    { path: "/register", element: <RegisterPage /> },
                    {
                        path: "/forgot-password",
                        element: <ForgotPasswordPage />,
                    },
                ],
            },
        ],
    },

    // Anyone (links from emails)
    {
        element: <AuthLayout />,
        children: [
            { path: "/verify-email/:token", element: <VerifyEmailPage /> },
            { path: "/reset-password/:token", element: <ResetPasswordPage /> },
        ],
    },

    // Logged-IN only
    {
        element: <ProtectedRoute />,
        children: [
            {
                element: <AppLayout />,
                children: [
                    {
                        path: "/",
                        element: <Navigate to="/dashboard" replace />,
                    },
                    { path: "/dashboard", element: <DashboardPage /> },
                    { path: "/contacts", element: <ContactsPage /> },
                    { path: "/transactions", element: <TransactionsPage /> },
                    {
                        path: "/transactions/new",
                        element: <NewTransactionPage />,
                    },
                    {
                        path: "/transactions/:transactionId",
                        element: <TransactionDetailPage />,
                    },
                    {
                        path: "/transactions/:transactionId/edit",
                        element: <EditTransactionPage />,
                    },
                    { path: "/settings", element: <SettingsPage /> },
                ],
            },
        ],
    },

    { path: "*", element: <NotFoundPage /> },
]);
```

**How to read nested routes:** a route without `path` is a **wrapper**. For `/contacts` the router renders:

```text
<ProtectedRoute>          → checks login, renders <Outlet/>
  <AppLayout>             → navbar + sidebar, renders <Outlet/>
    <ContactsPage/>       → the actual page
```

Same idea as backend middleware: `router.use(verifyJWT)` then the handler.

### 9.10 Layouts

#### `layouts/AppLayout.jsx`

```jsx
import { NavLink, Outlet, useNavigate } from "react-router";
import { useAuth } from "../features/auth/useAuth";

const links = [
    { to: "/dashboard", label: "Dashboard" },
    { to: "/transactions", label: "Transactions" },
    { to: "/contacts", label: "Contacts" },
    { to: "/settings", label: "Settings" },
];

export default function AppLayout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate("/login", { replace: true });
    };

    return (
        <div className="min-h-screen bg-gray-50">
            <header className="flex items-center justify-between border-b bg-white px-6 py-3">
                <span className="font-bold">BorrowBox</span>
                <nav className="flex gap-4">
                    {links.map((l) => (
                        <NavLink
                            key={l.to}
                            to={l.to}
                            className={({ isActive }) =>
                                isActive
                                    ? "font-semibold text-blue-600"
                                    : "text-gray-600"
                            }
                        >
                            {l.label}
                        </NavLink>
                    ))}
                </nav>
                <div className="flex items-center gap-3">
                    <span className="text-sm text-gray-600">
                        {user?.fullName}
                    </span>
                    <button
                        onClick={handleLogout}
                        className="text-sm text-red-600"
                    >
                        Logout
                    </button>
                </div>
            </header>

            {!user?.isEmailVerified && (
                <div className="bg-yellow-100 px-6 py-2 text-sm">
                    Please verify your email. Didn't get it? Resend it from
                    Settings.
                </div>
            )}

            <main className="mx-auto max-w-5xl p-6">
                <Outlet /> {/* ← the current page renders here */}
            </main>
        </div>
    );
}
```

`AuthLayout` is the same idea: a centered card with `<Outlet />` inside.

### 9.11 `LoginPage.jsx`: the form pattern you'll reuse everywhere

```jsx
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useAuth } from "../useAuth";
import { getErrorMessage, getFieldErrors } from "../../../lib/errors";

export default function LoginPage() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const from = location.state?.from?.pathname ?? "/dashboard";

    const [form, setForm] = useState({ email: "", password: "" });
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleChange = (e) =>
        setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault(); // stop the browser from reloading the page
        setError("");
        setFieldErrors({});
        setIsSubmitting(true);
        try {
            await login(form);
            navigate(from, { replace: true }); // back to where they were trying to go
        } catch (err) {
            setError(getErrorMessage(err)); // "Invalid Credentials", "Too many attempts…"
            setFieldErrors(getFieldErrors(err)); // { email: "Email is invalid!" }
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <h1 className="text-2xl font-bold">Log in</h1>
            {error && (
                <p className="rounded bg-red-50 p-2 text-sm text-red-700">
                    {error}
                </p>
            )}

            <div>
                <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="Email"
                    className="w-full rounded border p-2"
                    required
                />
                {fieldErrors.email && (
                    <p className="text-sm text-red-600">{fieldErrors.email}</p>
                )}
            </div>

            <div>
                <input
                    name="password"
                    type="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Password"
                    className="w-full rounded border p-2"
                    required
                />
                {fieldErrors.password && (
                    <p className="text-sm text-red-600">
                        {fieldErrors.password}
                    </p>
                )}
            </div>

            <button
                disabled={isSubmitting}
                className="w-full rounded bg-blue-600 p-2 text-white disabled:opacity-50"
            >
                {isSubmitting ? "Logging in…" : "Log in"}
            </button>

            <div className="flex justify-between text-sm">
                <Link to="/register">Create account</Link>
                <Link to="/forgot-password">Forgot password?</Link>
            </div>
        </form>
    );
}
```

**Pattern:** `form state` + `handleChange` + `handleSubmit` with `try/catch/finally` + `isSubmitting` + `error` + `fieldErrors`. Register, forgot, reset and change-password pages are the **same shape** with different fields and a different `authApi` call.

### 9.12 `VerifyEmailPage.jsx`: reading a URL param and calling the API once

```jsx
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { authApi } from "../auth.api";
import { useAuth } from "../useAuth";
import { getErrorMessage } from "../../../lib/errors";

export default function VerifyEmailPage() {
    const { token } = useParams(); // from /verify-email/:token
    const { user, refreshUser } = useAuth();
    const [state, setState] = useState({ status: "loading", message: "" });

    useEffect(() => {
        let ignore = false; // StrictMode runs this twice: ignore the stale run
        authApi
            .verifyEmail(token)
            .then(() => {
                if (ignore) return;
                setState({ status: "success", message: "Email verified!" });
                if (user) refreshUser(); // update the banner
            })
            .catch(
                (err) =>
                    !ignore &&
                    setState({
                        status: "error",
                        message: getErrorMessage(err),
                    }),
            );
        return () => {
            ignore = true;
        };
    }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

    if (state.status === "loading") return <p>Verifying…</p>;
    return (
        <div>
            <p>{state.message}</p>
            <Link to={user ? "/dashboard" : "/login"}>Continue</Link>
        </div>
    );
}
```

> ⚠️ Because of StrictMode the request may be sent **twice**. The second call fails ("Token is invalid or Expired") because the first already used the token. The `ignore` flag makes sure the UI shows the **first** result. It only happens in development.

### 9.13 Data fetching, way #1: by hand (learn this first, once)

```jsx
// DashboardPage.jsx, the manual version
import { useEffect, useState } from "react";
import { dashboardApi } from "./dashboard.api";
import { getErrorMessage } from "../../lib/errors";

export default function DashboardPage() {
    const [data, setData] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let ignore = false;
        dashboardApi
            .get()
            .then((d) => !ignore && setData(d))
            .catch((e) => !ignore && setError(getErrorMessage(e)))
            .finally(() => !ignore && setIsLoading(false));
        return () => {
            ignore = true;
        };
    }, []);

    if (isLoading) return <p>Loading…</p>;
    if (error) return <p className="text-red-600">{error}</p>;
    return <pre>{JSON.stringify(data, null, 2)}</pre>;
}
```

Write this once and feel the problems: 3 `useState`s per fetch, no caching (navigating away and back refetches), no way to tell other pages "transactions changed, refetch". **That pain is why TanStack Query exists.**

### 9.14 Data fetching, way #2: TanStack Query (use this everywhere after)

#### `features/dashboard/dashboard.api.js`

```js
import { api } from "../../api/axios";

export const dashboardApi = {
    get: () => api.get("/dashboard").then((r) => r.data.data),
    // → { summary: { totalActive, totalReturned, totalOverdue, moneyLent, moneyBorrowed }, dueToday, recentTransactions }
};
```

#### `features/dashboard/dashboard.hooks.js`

```js
import { useQuery } from "@tanstack/react-query";
import { dashboardApi } from "./dashboard.api";

export const dashboardKeys = { all: ["dashboard"] };

export function useDashboard() {
    return useQuery({ queryKey: dashboardKeys.all, queryFn: dashboardApi.get });
}
```

#### `features/dashboard/DashboardPage.jsx`

```jsx
import { Link } from "react-router";
import { useDashboard } from "./dashboard.hooks";
import { getErrorMessage } from "../../lib/errors";
import { formatMoney } from "../../lib/format";
import Spinner from "../../components/ui/Spinner";
import TransactionMiniList from "./components/TransactionMiniList";

export default function DashboardPage() {
    const { data, isPending, isError, error, refetch } = useDashboard();

    if (isPending) return <Spinner />;
    if (isError)
        return (
            <div>
                <p className="text-red-600">{getErrorMessage(error)}</p>
                <button onClick={() => refetch()}>Retry</button>
            </div>
        );

    const { summary, dueToday, recentTransactions } = data;

    const cards = [
        { label: "Active", value: summary.totalActive },
        { label: "Overdue", value: summary.totalOverdue },
        { label: "Returned", value: summary.totalReturned },
        { label: "Money lent", value: formatMoney(summary.moneyLent) },
        { label: "Money borrowed", value: formatMoney(summary.moneyBorrowed) },
    ];

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold">Dashboard</h1>
                <Link
                    to="/transactions/new"
                    className="rounded bg-blue-600 px-4 py-2 text-white"
                >
                    + New
                </Link>
            </div>

            <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
                {cards.map((c) => (
                    <div key={c.label} className="rounded border bg-white p-4">
                        <p className="text-sm text-gray-500">{c.label}</p>
                        <p className="text-xl font-semibold">{c.value}</p>
                    </div>
                ))}
            </div>

            <section>
                <h2 className="mb-2 font-semibold">Due today</h2>
                <TransactionMiniList
                    items={dueToday}
                    emptyText="Nothing due today 🎉"
                />
            </section>

            <section>
                <h2 className="mb-2 font-semibold">Recent activity</h2>
                <TransactionMiniList
                    items={recentTransactions}
                    emptyText="No transactions yet."
                />
            </section>
        </div>
    );
}
```

The component only says **what** data it needs. Caching, loading state, retry and refetch are handled for it.

### 9.15 Contacts: queries + mutations + cache invalidation

#### `features/contacts/contacts.api.js`

```js
import { api } from "../../api/axios";

export const contactsApi = {
    list: () => api.get("/contacts").then((r) => r.data.data),
    getById: (id) => api.get(`/contacts/${id}`).then((r) => r.data.data),
    create: (payload) =>
        api.post("/contacts", payload).then((r) => r.data.data),
    update: (id, payload) =>
        api.patch(`/contacts/${id}`, payload).then((r) => r.data.data),
    remove: (id) => api.delete(`/contacts/${id}`),
};
```

#### `features/contacts/contacts.hooks.js`

```js
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { contactsApi } from "./contacts.api";

// Query keys: an "address" for each piece of cached data
export const contactKeys = {
    all: ["contacts"],
    detail: (id) => ["contacts", id],
};

export function useContacts() {
    return useQuery({ queryKey: contactKeys.all, queryFn: contactsApi.list });
}

export function useCreateContact() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: contactsApi.create,
        // After a write succeeds, mark the list as stale → it refetches automatically
        onSuccess: () =>
            queryClient.invalidateQueries({ queryKey: contactKeys.all }),
    });
}

export function useUpdateContact() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, ...payload }) => contactsApi.update(id, payload),
        onSuccess: () =>
            queryClient.invalidateQueries({ queryKey: contactKeys.all }),
    });
}

export function useDeleteContact() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: contactsApi.remove,
        onSuccess: () =>
            queryClient.invalidateQueries({ queryKey: contactKeys.all }),
    });
}
```

#### Using a mutation in a page

```jsx
const deleteContact = useDeleteContact();

const handleDelete = (contact) => {
    if (!confirm(`Delete ${contact.name}?`)) return;
    deleteContact.mutate(contact._id, {
        onSuccess: () => toast.success("Contact deleted"),
        onError: (err) => toast.error(getErrorMessage(err)), // shows the 409 "has transactions" message
    });
};

<button onClick={() => handleDelete(c)} disabled={deleteContact.isPending}>
    Delete
</button>;
```

**The read/write loop:**

```text
useContacts()  ──reads──▶  cache["contacts"]  ◀──fetches── GET /contacts
                                  ▲
useCreateContact().mutate()  ──POST /contacts──▶ success ──invalidate("contacts")──┘
                                                                (refetch, UI updates by itself)
```

### 9.16 Transactions: filters in the URL + pagination

#### `features/transactions/transactions.api.js`

```js
import { api, cleanParams } from "../../api/axios";

export const transactionsApi = {
    list: (filters) =>
        api
            .get("/transactions", { params: cleanParams(filters) })
            .then((r) => r.data.data), // { data, pagination }
    getById: (id) => api.get(`/transactions/${id}`).then((r) => r.data.data),
    create: (payload) =>
        api.post("/transactions", payload).then((r) => r.data.data),
    update: (id, payload) =>
        api.patch(`/transactions/${id}`, payload).then((r) => r.data.data),
    remove: (id) => api.delete(`/transactions/${id}`),
    updateStatus: (id, transactionStatus) =>
        api
            .patch(`/transactions/${id}/updatestatus`, { transactionStatus })
            .then((r) => r.data.data),
};
```

#### `features/transactions/transactions.hooks.js`

```js
import {
    keepPreviousData,
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";
import { transactionsApi } from "./transactions.api";
import { dashboardKeys } from "../dashboard/dashboard.hooks";

export const transactionKeys = {
    all: ["transactions"],
    list: (filters) => ["transactions", "list", filters], // different filters = different cache entry
    detail: (id) => ["transactions", "detail", id],
};

export function useTransactions(filters) {
    return useQuery({
        queryKey: transactionKeys.list(filters),
        queryFn: () => transactionsApi.list(filters),
        placeholderData: keepPreviousData, // keep showing page 1 while page 2 loads (no flicker)
    });
}

export function useTransaction(id) {
    return useQuery({
        queryKey: transactionKeys.detail(id),
        queryFn: () => transactionsApi.getById(id),
        enabled: !!id,
    });
}

// A transaction change affects lists, details AND the dashboard numbers
function useInvalidateTransactions() {
    const queryClient = useQueryClient();
    return () => {
        queryClient.invalidateQueries({ queryKey: transactionKeys.all }); // prefix match: all lists + details
        queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    };
}

export function useCreateTransaction() {
    const invalidate = useInvalidateTransactions();
    return useMutation({
        mutationFn: transactionsApi.create,
        onSuccess: invalidate,
    });
}

export function useUpdateTransaction() {
    const invalidate = useInvalidateTransactions();
    return useMutation({
        mutationFn: ({ id, ...payload }) => transactionsApi.update(id, payload),
        onSuccess: invalidate,
    });
}

export function useUpdateTransactionStatus() {
    const invalidate = useInvalidateTransactions();
    return useMutation({
        mutationFn: ({ id, status }) =>
            transactionsApi.updateStatus(id, status),
        onSuccess: invalidate,
    });
}

export function useDeleteTransaction() {
    const invalidate = useInvalidateTransactions();
    return useMutation({
        mutationFn: transactionsApi.remove,
        onSuccess: invalidate,
    });
}
```

#### `TransactionsPage.jsx`: the key parts

```jsx
import { useSearchParams, Link } from "react-router";
import {
    useTransactions,
    useUpdateTransactionStatus,
} from "../transactions.hooks";

export default function TransactionsPage() {
    // Filters live in the URL: /transactions?status=active&type=lend&page=2
    // → refresh keeps them, back button works, links are shareable
    const [searchParams, setSearchParams] = useSearchParams();

    const filters = {
        page: Number(searchParams.get("page") ?? 1),
        limit: 10,
        status: searchParams.get("status") ?? "",
        type: searchParams.get("type") ?? "",
        assetType: searchParams.get("assetType") ?? "",
        search: searchParams.get("search") ?? "",
        overdue: searchParams.get("overdue") ?? "",
    };

    const { data, isPending, isError, error, isPlaceholderData } =
        useTransactions(filters);
    const updateStatus = useUpdateTransactionStatus();

    const setFilter = (key, value) => {
        const next = new URLSearchParams(searchParams);
        value ? next.set(key, value) : next.delete(key);
        if (key !== "page") next.delete("page"); // changing a filter → back to page 1
        setSearchParams(next);
    };

    // …render <TransactionFilters filters={filters} onChange={setFilter} />
    // …render rows from data.data (Spinner if isPending, error if isError, EmptyState if data.data.length === 0)
    // …"Mark returned" → updateStatus.mutate({ id: t._id, status: "returned" })
    // …<Pagination page={data.pagination.page} totalPages={data.pagination.totalPages}
    //               onChange={(p) => setFilter("page", String(p))} disabled={isPlaceholderData} />
}
```

**Exercise:** debounce the search input (only update the URL 400 ms after the user stops typing) so you don't send a request on every keystroke.

#### `TransactionForm.jsx`: conditional fields (item vs money)

Key idea: one form component, used by **both** New and Edit pages. The page decides what to do on submit.

```jsx
// Props: { initialValues, onSubmit, isSubmitting, submitLabel }
// Uses useContacts() to fill the contact <select>; if no contacts → link to /contacts.

const buildPayload = (form) => ({
    contactId: form.contactId,
    type: form.type,
    assetType: form.assetType,
    dueDate: form.dueDate || undefined, // "2026-12-05" from <input type="date">
    notes: form.notes || undefined,
    ...(form.assetType === "item"
        ? {
              item: {
                  name: form.itemName,
                  description: form.itemDescription || undefined,
              },
          }
        : { amount: Number(form.amount), currency: form.currency || "INR" }),
});

// In JSX:
{
    form.assetType === "item" ? (
        <>{/* itemName, itemDescription inputs */}</>
    ) : (
        <>
            {/* amount (type="number" min="0.01" step="0.01"), currency inputs */}
        </>
    );
}
```

```jsx
// NewTransactionPage.jsx
const createTransaction = useCreateTransaction();
const navigate = useNavigate();

<TransactionForm
    submitLabel="Create"
    isSubmitting={createTransaction.isPending}
    onSubmit={(payload) =>
        createTransaction.mutate(payload, {
            onSuccess: (t) => {
                toast.success("Saved");
                navigate(`/transactions/${t._id}`);
            },
            onError: (err) => toast.error(getErrorMessage(err)),
        })
    }
/>;
```

---

## 10. Process Flows (end-to-end)

### 10.1 App boot / page refresh

```text
Browser loads /transactions
 ↓
main.jsx → App.jsx → AuthProvider mounts  (user=null, isLoading=true)
 ↓
RouterProvider matches /transactions → ProtectedRoute → isLoading → <Spinner/>
 ↓
AuthProvider useEffect → authApi.me() → GET /api/v1/auth/me  (cookie attached by browser)
 ↓
 ├─ 200 → setUser(user), isLoading=false → ProtectedRoute renders <Outlet/> → AppLayout → TransactionsPage
 │
 └─ 401 (access token expired) → interceptor → POST /auth/refresh
        ├─ 200 → new cookies → retry GET /auth/me → 200 → same as above ✅
        └─ 401 → onAuthFailure() → .catch → setUser(null), isLoading=false
                 → ProtectedRoute → <Navigate to="/login" state={{from:"/transactions"}}/>
```

### 10.2 Login

```text
LoginPage handleSubmit
 ↓  useAuth().login(form)
AuthContext.login → authApi.login → api.post("/auth/login")
 ↓
Backend: validator → loginUser → Set-Cookie: accessToken, refreshToken (HttpOnly) → { user }
 ↓
setUser(user)  → every useAuth() consumer re-renders (navbar shows name)
 ↓
navigate(from)  → "/transactions" (where they originally tried to go) or "/dashboard"
```

### 10.3 Any protected request (e.g. open Contacts)

```text
ContactsPage → useContacts() → cache["contacts"] empty? → contactsApi.list()
 → api.get("/contacts") → browser adds cookie → backend verifyJWT → getContacts → 200
 → r.data.data (array) → cache["contacts"] = [...] → ContactsPage re-renders with data
Navigate away and back within 30s (staleTime) → served from cache instantly, no request.
```

### 10.4 Access token expires mid-session

```text
User clicks "Mark returned" → PATCH /transactions/:id/updatestatus → 401
 ↓
interceptor: status 401, not retried, not an auth URL
 ↓
refreshPromise = POST /auth/refresh   (if 3 requests fail together, they all await this ONE promise)
 ↓ 200, new cookies
api(original) → PATCH again → 200 → mutation onSuccess → invalidate → UI updates
The user never notices.
```

### 10.5 Logout

```text
AppLayout "Logout" → useAuth().logout()
 → POST /auth/logout (backend clears refreshToken in DB + clears cookies)
 → setUser(null) + queryClient.clear()
 → navigate("/login")
```

### 10.6 Email verification

```text
Register → backend emails link  http://localhost:5173/verify-email/<token>   (needs §6 change #2)
 → user clicks → VerifyEmailPage → useParams().token → GET /api/v1/auth/verify-email/<token>
 → "Email verified!" → refreshUser() if logged in → yellow banner disappears
```

### 10.7 Forgot / reset password

```text
ForgotPasswordPage → POST /auth/forgot-password { email }
 → backend logs/emails  http://localhost:5173/reset-password/<token>   (needs §6 change #3)
 → ResetPasswordPage → useParams().token → POST /auth/reset-password/<token> { newPassword }
 → success → navigate("/login") with toast "Password reset, please log in"
```

---

## 11. Page Specifications

Each page **must** handle: loading, error (with message from backend), empty and success.

### Auth pages (`AuthLayout`)

| Page            | Route                    | API                                | Requirements                                                                                                                    |
| --------------- | ------------------------ | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Login           | `/login`                 | `POST /auth/login`                 | Email + password; show backend message on error; link to register & forgot; redirect to `from`                                  |
| Register        | `/register`              | `POST /auth/register`              | fullName, email, password (min 8), confirm password (frontend-only check); on success show "Check your email" and link to login |
| Forgot password | `/forgot-password`       | `POST /auth/forgot-password`       | Email; always show "If that email exists, a link was sent" style message                                                        |
| Reset password  | `/reset-password/:token` | `POST /auth/reset-password/:token` | New + confirm password; success → `/login`                                                                                      |
| Verify email    | `/verify-email/:token`   | `GET /auth/verify-email/:token`    | Auto-calls on mount; shows success or "invalid/expired"                                                                         |

### App pages (`AppLayout`, protected)

| Page               | Route                    | API                                  | Requirements                                                                                                                                                                                                                             |
| ------------------ | ------------------------ | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard          | `/dashboard`             | `GET /dashboard`                     | 5 summary cards; Due today list; Recent 5; "+ New transaction" button; each row links to detail                                                                                                                                          |
| Contacts           | `/contacts`              | contacts CRUD                        | List (name, email, phone); add form (inline or modal); edit; delete with confirm; show `409` message when contact has transactions; empty state with CTA                                                                                 |
| Transactions       | `/transactions`          | `GET /transactions`                  | Filters: status, type, assetType, overdue toggle, search; filters in URL; pagination; row shows contact name, asset (item name / formatted money), type, due date, status badge (incl. derived Overdue); "Mark returned" for active rows |
| New transaction    | `/transactions/new`      | `POST /transactions`                 | Contact select (from `useContacts`), type toggle (Lend/Borrow), asset toggle (Item/Money) with conditional fields, due date, notes; if no contacts → prompt to create one                                                                |
| Transaction detail | `/transactions/:id`      | `GET /transactions/:id`              | All fields; actions: Edit (hidden if returned), Mark returned, Cancel (status `cancelled`), Delete (confirm → back to list); 404 → "Not found"                                                                                           |
| Edit transaction   | `/transactions/:id/edit` | `PATCH /transactions/:id`            | Same `TransactionForm` with initial values; show `409` if returned                                                                                                                                                                       |
| Settings           | `/settings`              | change-password, resend-verification | Change password form (old, new, confirm); verification status + "Resend email" button if unverified                                                                                                                                      |
| Not found          | `*`                      | –                                    | Link back home                                                                                                                                                                                                                           |

### Shared components

`Button`, `Input` (label + error text), `Select`, `Spinner` (inline + `fullPage`), `ErrorMessage` (+ retry), `EmptyState` (text + optional action), `Pagination`, `StatusBadge`.

---

## 12. How It Scales: Recipes

### 12.1 Adding a whole new feature (e.g. Admin users, Reminders)

Once the backend route exists, the frontend work is always the same 5 steps:

```text
1. features/<name>/<name>.api.js      → plain functions calling api.get/post/patch/delete
2. features/<name>/<name>.hooks.js    → useQuery for reads, useMutation + invalidate for writes
3. features/<name>/<Name>Page.jsx     → uses the hooks, renders loading/error/empty/data
4. router.jsx                         → add { path: "/<name>", element: <NamePage/> }
5. AppLayout links array              → add the nav link
```

Nothing in `api/axios.js`, `AuthContext` or other features changes. **That's what "scales" means here.**

### 12.2 Adding a page to an existing feature

Steps 3 and 4 only. Reuse the feature's existing hooks.

### 12.3 Adding a new API call to an existing feature

Add one function to `*.api.js` and one hook to `*.hooks.js`. If it **writes**, decide which query keys it makes stale and invalidate them.

### 12.4 Role-based routes (when admin exists)

```jsx
// routes/RoleRoute.jsx
export default function RoleRoute({ roles }) {
    const { user } = useAuth();
    return roles.includes(user?.role) ? <Outlet /> : <Navigate to="/dashboard" replace />;
}

// router.jsx, inside the ProtectedRoute → AppLayout children:
{ element: <RoleRoute roles={["admin"]} />, children: [{ path: "/admin", element: <AdminPage /> }] }
```

The frontend check is **only for UX**. The backend must still enforce the role (it's the real security).

### 12.5 When the app gets big

- ✅ **Lazy-load routes** (done in v1.0) so the login page doesn't download the dashboard code: `{ path: "/contacts", lazy: () => import("./features/contacts/ContactsPage").then(m => ({ Component: m.default })) }`.
- **Path aliases**: configure `@/` → `src/` in `vite.config.js` to stop `../../../` imports.
- **Forms**: move to `react-hook-form` + `zod` when forms get long.
- **TypeScript**: convert one feature at a time.

---

## 13. Development Phases (build order)

Each phase ends with something you can **see working in the browser**.

### ✅ Phase 0: Repo + backend prep

- Move backend into `backend/` (§2). Make the backend changes from §6.
- ✅ `cd backend && npm run dev` still works.

### ✅ Phase 1: Skeleton

- Vite app, Tailwind, proxy, `.env`. `router.jsx` with **placeholder pages** (`<h1>Contacts</h1>`), `AppLayout` + `AuthLayout` with `<Outlet/>`, `NotFoundPage`.
- ✅ Clicking navbar links switches pages without a full reload.

### ✅ Phase 2: Axios + Auth (the hardest phase, take your time)

- `api/axios.js` (no interceptor yet), `auth.api.js`, `AuthContext`, `useAuth`, `LoginPage`, `RegisterPage`, logout button.
- `ProtectedRoute` + `PublicOnlyRoute`.
- ✅ Login works, refreshing the page keeps you logged in, logout sends you to `/login`, visiting `/dashboard` logged out redirects to `/login`.
- Then add the **refresh interceptor**. Set `ACCESS_TOKEN_EXPIRY=1m`, wait 1 minute and click around.
- ✅ Network tab shows `401 → /auth/refresh 200 → retry 200`.

### ✅ Phase 3: Dashboard (manual fetch first)

- Build it with `useEffect` (§9.13). Then install TanStack Query and rewrite it (§9.14).
- ✅ You can explain why the second version is better.

### ✅ Phase 4: Contacts (first full CRUD)

- List, create, edit, delete with mutations + invalidation + toasts.
- ✅ Creating a contact shows it in the list without a page refresh.

### ✅ Phase 5: Transactions

- List + filters in URL + pagination → New (form) → Detail → Edit → Mark returned / Cancel / Delete.
- ✅ Marking returned updates the list **and** the dashboard numbers.

### ✅ Phase 6: Remaining auth pages

- Verify email, forgot, reset, settings (change password, resend verification), unverified banner.
- ✅ Full flow from the emails works.

### ✅ Phase 7: Polish

- Shared UI components, empty states everywhere, disabled buttons while submitting, responsive layout, search debounce, page titles.
- ✅ Run the full smoke test: register → verify → login → contact → item transaction → money transaction → filters → mark returned → dashboard → change password → logout.

### Phase 8: Deployment

Frontend on Vercel (`frontend/vercel.json`), API on Render, database on MongoDB Atlas. These are set up in each provider's web dashboard.

---

## 14. Debugging Guide

Keep **DevTools → Network** open at all times. Click a request to see URL, status, request payload, response and cookies.

| Symptom                                               | Likely cause                                                  | Fix                                                                                                                               |
| ----------------------------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `CORS error` in console                               | Calling `http://localhost:3000` directly instead of `/api/v1` | Use the proxy (`baseURL: "/api/v1"`)                                                                                              |
| Login 200 but `/auth/me` is 401                       | Cookie not stored/sent                                        | `withCredentials: true`; check Application → Cookies; use Chrome/Firefox (Secure cookies on `http://localhost` are allowed there) |
| Refresh page → kicked to login                        | Guard doesn't wait for `isLoading`                            | §9.8                                                                                                                              |
| Infinite refresh loop                                 | Refreshing on `/auth/refresh` itself, or no `_retry` flag     | `NO_REFRESH_URLS` + `_retry`                                                                                                      |
| Every request duplicated in dev                       | `StrictMode`                                                  | Normal; disappears in production build                                                                                            |
| `422 Received Data is not valid!`                     | Payload doesn't match the validator                           | Check `errors` array in the response; check for empty strings in query params                                                     |
| `429 Too many attempts`                               | Auth rate limit (10 / 15 min)                                 | Wait, or raise the limit in dev                                                                                                   |
| UI doesn't update after create/delete                 | Missing `invalidateQueries`                                   | Invalidate the right key in `onSuccess`                                                                                           |
| `Cannot read properties of undefined (reading 'map')` | Rendering before data arrives, or wrong nesting               | Check `isPending` first; remember `data.data` for transactions                                                                    |
| `.env` value is `undefined`                           | Missing `VITE_` prefix or server not restarted                | Rename + restart                                                                                                                  |
| `useAuth must be used inside <AuthProvider>`          | Component rendered outside the provider                       | Check `App.jsx` order                                                                                                             |

---

## 15. Concepts Checklist (you should be able to explain each)

- [ ] What `<Outlet />` is and how nested routes + layouts render
- [ ] Difference between `<Link>`, `<NavLink>`, `<Navigate>` and `useNavigate()`
- [ ] `useParams` (`/transactions/:id`) vs `useSearchParams` (`?status=active`)
- [ ] What Context solves and why only auth goes in it
- [ ] Why tokens are in HttpOnly cookies and not `localStorage`
- [ ] What `withCredentials` does
- [ ] How the response interceptor refreshes and retries, and why `_retry` exists
- [ ] Why the route guard must wait for `isLoading`
- [ ] What a query key is, and what `invalidateQueries` does
- [ ] Server state vs client state
- [ ] Why the Vite proxy removes CORS problems in dev
- [ ] Why the frontend role check is not security

---

## 16. Beginner Principle

Same as the backend: **don't build everything at once.** Get one vertical slice working end to end (login → dashboard), then copy that _pattern_ (not the code) to every other feature. When something breaks, find which of the 5 layers (§4) it broke in, using the Network tab.
