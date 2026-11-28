# BorrowBox Frontend

React single-page app for BorrowBox. It talks to the Express API in [`../backend`](../backend).

## Stack

React 19 · Vite 8 · React Router 8 (data router, lazy routes) · TanStack Query 5 · Axios · Tailwind CSS 4 · react-hot-toast · oxlint · Prettier

## Scripts

```bash
cp .env.example .env
npm install
npm run dev          # http://localhost:5173 (backend must run on :3000)
npm run build        # production build → dist/
npm run preview      # serve the production build
npm run lint         # oxlint
npm run format       # prettier
```

| Variable            | Default   | Notes                                                            |
| ------------------- | --------- | ---------------------------------------------------------------- |
| `VITE_API_BASE_URL` | `/api/v1` | Keep relative: `/api` is proxied by Vite (dev) and Vercel (prod) |

Only `VITE_*` variables reach the browser. Never put secrets in them.

## Structure

```text
src/
├── main.jsx, App.jsx      entry + providers (Query, Auth, Router)
├── router.jsx             routes, guards, layouts, lazy-loaded pages
├── api/axios.js           shared client: cookies + 401 → refresh → retry
├── lib/                   constants, error parsing, formatting, query client
├── hooks/                 useDebounce, useDocumentTitle
├── components/            shared UI
├── layouts/               AuthLayout, AppLayout
├── routes/                ProtectedRoute, PublicOnlyRoute
├── pages/                 404 and error boundary
└── features/              auth · dashboard · contacts · transactions
                           (each: *.api.js → *.hooks.js → pages/components)
```

## Auth model

The API sets `accessToken` and `refreshToken` as **HttpOnly cookies**; the frontend never stores or reads tokens. On load, `AuthProvider` calls `GET /auth/me`. On any `401`, the Axios interceptor makes one shared `POST /auth/refresh` call and replays the failed requests. If the refresh fails, the user is signed out locally and redirected to `/login`.

## Deployment

`vercel.json` proxies `/api/*` to the backend (same-origin cookies, no CORS), adds the SPA fallback and sets security headers (CSP, HSTS, frame-ancestors). Replace `YOUR-API.onrender.com` with your Render URL. See [`docs/DEPLOYMENT.md`](../docs/DEPLOYMENT.md).
