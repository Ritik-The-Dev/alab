# Alab Task Tracker

A complete MERN stack task tracker built for the Alab Technology technical task. Users create an account, sign in, and manage a private list of tasks with search, filters, due-date sorting, pagination, and a per-status summary calculated with a MongoDB aggregation pipeline.

- **Frontend:** React 19 + Vite 8 + React Router 7
- **Backend:** Node.js (ESM) + Express 5 + MongoDB (Mongoose 9)
- **Auth:** JWT bearer tokens with bcrypt-hashed passwords

---

## Table of contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Project structure](#project-structure)
4. [Prerequisites](#prerequisites)
5. [Getting started](#getting-started)
6. [Deploying to Vercel](#deploying-to-vercel)
7. [Environment variables](#environment-variables)
8. [Sample data](#sample-data)
9. [Scripts](#scripts)
10. [API reference](#api-reference)
11. [Database design](#database-design)
12. [Validation and error format](#validation-and-error-format)
13. [Design and implementation decisions](#design-and-implementation-decisions)
14. [Tests](#tests)
15. [Unfinished items and future improvements](#unfinished-items-and-future-improvements)

---

## Features

### Authentication

- Register with name, email, and password; passwords are validated for strength and hashed with bcrypt (10 rounds) before being stored.
- Login returns a signed JWT; the token is sent as `Authorization: Bearer <token>` on protected requests.
- `GET /api/auth/me` restores the session on page reload.
- Duplicate emails return `409` with a clear message. Invalid login returns a single generic `401` message so it does not reveal whether an email exists.
- Login/register forms include inline validation, show/hide password, loading states, and server error mapping.

### Task management

- Create, read, update, and delete tasks. Every task belongs to one user, and all queries are scoped to the signed-in user.
- Task fields: `title`, `description`, `status`, `priority`, `dueDate`.
- Search by title (case-insensitive substring), filter by status and priority, sort by due date ascending/descending, and paginate results.
- Attempting to read, update, or delete another user's task returns `404`, so the API never confirms that someone else's task exists.
- The UI updates the list and summary after every create, update, or delete, and shows a confirmation toast.

### Summary and UI

- Four summary cards (total, to do, in progress, done) are powered by `GET /api/tasks/summary`, which runs a MongoDB aggregation over the signed-in user's tasks. Clicking a card filters the list by that status.
- Loading skeletons, empty states (no tasks / no filter matches), inline error panels with retry, and a paginated list.
- Responsive layout (single-column cards and stacked controls on small screens), keyboard-accessible modal dialogs (focus trap, Escape/backdrop close, focus restore), semantic labels, `aria-invalid`/`aria-describedby` error wiring, and reduced-motion support.

---

## Tech stack

| Layer        | Technology                                                                   |
| ------------ | ---------------------------------------------------------------------------- |
| Frontend     | React 19, React Router 7, Vite 8, lucide-react icons, Plus Jakarta Sans font |
| Backend      | Node.js 22+, Express 5, express-validator 7, helmet, cors, morgan            |
| Database     | MongoDB via Mongoose 9                                                       |
| Auth         | jsonwebtoken 9 (JWT), bcryptjs 3                                             |
| Backend tests| Node's built-in test runner, Supertest, mongodb-memory-server                |
| Lint         | ESLint 10 with React Hooks and React Refresh rules                           |

---

## Project structure

```text
alab/
├── package.json                 # Root scripts (install, dev, build, test, lint, seed)
├── vercel.json                  # Vercel Services config (client + server, public rewrites)
├── server/
│   ├── .env.example             # Documented environment variables (no secrets)
│   ├── scripts/seed.js          # Environment-driven sample data seeder
│   ├── src/
│   │   ├── app.js               # Express app (helmet, CORS, JSON limit, routes)
│   │   ├── server.js            # Startup + graceful shutdown
│   │   ├── config/              # env validation, MongoDB connection
│   │   ├── controllers/         # authController.js, taskController.js
│   │   ├── middleware/          # requireAuth, validate, errorHandler
│   │   ├── models/              # User.js, Task.js (schemas + indexes)
│   │   ├── routes/              # /api/auth, /api/tasks
│   │   ├── utils/               # ApiError, token signing
│   │   └── validators/          # express-validator rule sets
│   └── tests/                   # auth.test.js, tasks.test.js, helpers/
└── client/
    ├── index.html
    ├── vite.config.js           # Dev server on :5173, proxies /api to :5000
    └── src/
        ├── api/                 # fetch wrapper (client.js) and task endpoints
        ├── components/          # Auth layout, summary cards, task list/card, modals, toast…
        ├── context/             # AuthProvider + useAuth hook
        ├── pages/               # Login, Register, Dashboard, NotFound
        ├── styles/              # global tokens, auth, dashboard, modals
        └── utils/               # validation, date formatting, error mapping
```

---

## Prerequisites

- **Node.js 22.12 or newer** and npm.
- A **MongoDB** instance: a local `mongod` service or a free MongoDB Atlas cluster. The app only needs a connection string in `MONGODB_URI`.
- On Windows PowerShell you may need `npm.cmd` instead of `npm` if script execution is disabled.

> The automated backend tests do **not** need a local MongoDB. They start an in-memory MongoDB using `mongodb-memory-server`, which downloads a `mongod` binary on first run (network access required once).

---

## Getting started

### 1. Install dependencies

From the project root:

```bash
npm install
npm run install:all
```

`npm install` installs the root tooling (`concurrently`); `npm run install:all` installs `server/` and `client/` packages.

### 2. Configure environment variables

Copy the example file and fill in your own values:

```bash
# macOS / Linux
cp server/.env.example server/.env

# Windows (cmd / PowerShell)
copy server\.env.example server\.env
```

Generate a strong JWT secret, for example:

```bash
openssl rand -hex 32
# or
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Set `JWT_SECRET` to that value, point `MONGODB_URI` at your MongoDB instance, and set `SEED_USER_EMAIL` plus a strong `SEED_USER_PASSWORD` if you want to load the sample data. **Never commit `server/.env`** — it is ignored by git.

### 3. (Optional) Load sample data

With MongoDB running and `SEED_USER_*` values set in `server/.env`:

```bash
npm run seed
```

### 4. Run the app

```bash
npm run dev
```

| Service  | URL                     |
| -------- | ----------------------- |
| Frontend | http://localhost:5173   |
| API      | http://localhost:5000   |
| Health   | http://localhost:5000/api/health |

The Vite dev server proxies `/api` requests to `http://localhost:5000`, so the browser makes same-origin requests during development and the client needs no API URL configuration.

You can also run the processes separately with `npm run dev:server` and `npm run dev:client`.

### 5. Sign in

- Register a new account at `/register`, or
- Use the sample account: sign in with the `SEED_USER_EMAIL` and `SEED_USER_PASSWORD` values you set in `server/.env`. (No credentials are committed to the repository.)

---

## Deploying to Vercel

The repository is configured for [Vercel Services](https://vercel.com/docs/services) (Beta) as **one project with two services**, defined in the root `vercel.json`.

### Services and routing

| Service  | Root      | Framework | Entrypoint     | Public path     | Notes                                                                 |
| -------- | --------- | --------- | -------------- | --------------- | --------------------------------------------------------------------- |
| `client` | `client/` | `vite`    | Vite build     | `/` (everything) | Service-scoped rewrite sends deep links such as `/login` and `/dashboard` to `/index.html`. |
| `server` | `server/` | `express` | `src/app.js`   | `/api/(.*)`      | Runs as one Vercel Function. Routes keep their `/api` prefix because the service receives the original request path. |

Top-level rewrites are evaluated in order: `/api/(.*)` goes to `server`, then the catch-all `/(.*)` goes to `client`. The browser always calls the API on the same origin (`VITE_API_URL=/api`, the default), so it uses the public `/api` rewrite.

**Bindings: none.** There is no server-to-server call to protect: the React app runs in the browser and reaches the API through the public `/api` rewrite, and the Express service does not call the frontend. Bindings only inject an internal URL for runtime calls between services, so adding one would not be used by this app (and a static Vite build cannot read binding variables).

### Required Vercel environment variables

Set these in the Vercel project for **Production** and **Preview** (Project → Settings → Environment Variables, or `vercel env add`). Do not commit them.

| Variable         | Required | Notes                                                                 |
| ---------------- | -------- | --------------------------------------------------------------------- |
| `JWT_SECRET`     | Yes      | Random string of at least 32 characters; use a different value per environment. |
| `MONGODB_URI`    | Yes      | A MongoDB deployment reachable from Vercel, such as a MongoDB Atlas cluster. Do not use `localhost` or `127.0.0.1`. Allow Vercel's network access in Atlas (for example `0.0.0.0/0` for a demo, or Vercel's static IPs on paid plans). |
| `JWT_EXPIRES_IN` | No       | Token lifetime, default `1d`.                                         |
| `CLIENT_ORIGIN`  | No       | Extra comma-separated browser origins allowed by CORS. Same-origin requests through the deployment URL (including preview URLs) are always allowed automatically, so this can stay unset. |

`PORT` is only for local development; Vercel ignores it because the Express app is invoked as a function instead of listening on a port. Leave `VITE_API_URL` unset (or `/api`) in Vercel too.

The server's Vercel entrypoint is `server/src/app.js`. Unlike `server/src/server.js` (which connects at startup and calls `app.listen` for local development), `app.js` ensures a database connection on each request through `connectDatabase()` and reuses it while the function instance stays warm. If MongoDB cannot be reached, the API responds with `503` and a generic message.

### Deploying and local checks

```bash
# Link this directory to a Vercel project (once) and add the env vars above,
# or import the repository in the Vercel dashboard.
vercel link
vercel env add JWT_SECRET      # repeat for MONGODB_URI and any optional variables

# Run both services together locally, with the same public rewrites and any
# binding variables injected. Add --local to skip linking/logging in.
vercel dev

# Deploy a preview, then production when ready.
vercel
vercel --prod
```

To load sample data into the hosted database, run the seeder locally with the same `MONGODB_URI` (and `SEED_USER_EMAIL` / `SEED_USER_PASSWORD`) in `server/.env` or the shell:

```bash
npm run seed
```

Seeding is not part of the Vercel build and is never run automatically on deploy. The existing `npm run dev` workflow (API on `:5000`, Vite on `:5173` with its `/api` proxy) is unchanged for day-to-day local development.

---

## Environment variables

All backend variables live in `server/.env` (see `server/.env.example`). The server validates them at startup and exits with a clear message if something is missing.

| Variable              | Required | Default                                             | Description                                                                 |
| --------------------- | -------- | --------------------------------------------------- | --------------------------------------------------------------------------- |
| `NODE_ENV`            | No       | `development`                                       | Set to `production` in production; `test` is used by the test suite.         |
| `PORT`                | No       | `5000`                                              | API port (integer 1–65535).                                                 |
| `MONGODB_URI`         | No       | `mongodb://127.0.0.1:27017/alab_task_tracker`       | MongoDB connection string.                                                  |
| `JWT_SECRET`          | **Yes**  | —                                                   | Random secret, **minimum 32 characters**. The server refuses to start otherwise. |
| `JWT_EXPIRES_IN`      | No       | `1d`                                                | Token lifetime (e.g. `1h`, `1d`).                                           |
| `CLIENT_ORIGIN`       | No       | `http://localhost:5173`                             | Comma-separated list of extra browser origins allowed by CORS. Same-origin requests are always allowed (this covers the Vercel `/api` rewrite, including preview URLs). |
| `SEED_USER_NAME`      | No       | `Demo User`                                         | Display name for the sample account (2–50 characters).                     |
| `SEED_USER_EMAIL`     | Seed     | —                                                   | Email for the sample account; must be a valid email.                        |
| `SEED_USER_PASSWORD`  | Seed     | —                                                   | Strong password for the sample account (8–72 chars, upper, lower, number).  |

`SEED_*` values are only read by `npm run seed`. Leaving `SEED_USER_PASSWORD` blank makes the seeder exit with an explanatory error instead of falling back to a weak default.

On Vercel, set `JWT_SECRET` and `MONGODB_URI` (plus optional variables as needed) in the project's environment variables instead of uploading `server/.env`; see [Deploying to Vercel](#deploying-to-vercel).

---

## Sample data

`server/scripts/seed.js` creates (or reuses) the sample user identified by `SEED_USER_EMAIL` and replaces **only that user's** tasks with 13 realistic samples:

- 6 × `todo`, 3 × `in_progress`, 4 × `done`
- A mix of `low`, `medium`, and `high` priorities
- Due dates are relative to the day the seeder runs, so the data always includes overdue, due-today, due-tomorrow, and upcoming tasks.

If the sample user already exists, the seeder leaves its password unchanged and only refreshes its tasks. Other users' data is never touched. The seeder has no hardcoded credentials.

---

## Scripts

Run from the project root:

| Command                | What it does                                                               |
| ---------------------- | -------------------------------------------------------------------------- |
| `npm run install:all`  | Install dependencies in `server/` and `client/`.                           |
| `npm run dev`          | Start the API (nodemon-style `node --watch`) and Vite dev server together. |
| `npm run dev:server`   | Start only the API on port `5000`.                                         |
| `npm run dev:client`   | Start only the Vite dev server on port `5173`.                             |
| `npm run seed`         | Seed the sample account and 13 tasks (requires MongoDB).                   |
| `npm test`             | Run the backend test suite (in-memory MongoDB).                            |
| `npm run lint`         | Lint the client with ESLint.                                               |
| `npm run build`        | Build the production frontend bundle into `client/dist`.                   |

Client-only commands (`npm run lint`, `npm run build`, `npm run preview`) are available in `client/`.

---

## API reference

Base URL in development: `http://localhost:5000/api`. On Vercel the API is served from the same origin as the frontend under `/api`.

- All request and response bodies are JSON.
- Protected endpoints require the header `Authorization: Bearer <token>`.
- Dates use the `YYYY-MM-DD` format (date only, no time component).

### Response shapes

| Situation               | Status | Body                                                                     |
| ----------------------- | ------ | ------------------------------------------------------------------------ |
| Auth success            | 200/201| `{ "message": "…", "data": { "token": "…", "user": { … } } }`            |
| Current user            | 200    | `{ "data": { "user": { "id", "name", "email", "createdAt" } } }`         |
| Task list               | 200    | `{ "data": [Task, …], "pagination": { "page", "limit", "total", "totalPages", "hasNextPage", "hasPreviousPage" } }` |
| Single task / mutation  | 200/201| `{ "message": "…", "data": Task }`                                        |
| Task summary            | 200    | `{ "data": { "todo": 6, "in_progress": 3, "done": 4, "total": 13 } }`     |
| Delete task             | 200    | `{ "message": "Task deleted successfully." }`                             |
| Error                   | 4xx/5xx| `{ "message": "…", "errors"?: [{ "field": "title", "message": "…" }] }`   |

**Task object**

```json
{
  "id": "675f1c2ab0d9e4f1a2b3c4d5",
  "title": "Write integration tests for auth",
  "description": "Cover registration, login, expired tokens and duplicate email responses.",
  "status": "in_progress",
  "priority": "medium",
  "dueDate": "2026-12-30",
  "createdAt": "2026-12-28T09:15:00.000Z",
  "updatedAt": "2026-12-28T09:15:00.000Z"
}
```

### Endpoints

#### Auth

| Method | Path                 | Auth   | Description                                                     |
| ------ | -------------------- | ------ | --------------------------------------------------------------- |
| `POST` | `/api/auth/register` | Public | Create an account. Body: `name`, `email`, `password`. Returns `201` with token and user. |
| `POST` | `/api/auth/login`    | Public | Sign in. Body: `email`, `password`. Returns `200` with token and user. |
| `GET`  | `/api/auth/me`       | Bearer | Return the signed-in user from the token.                       |

Register rules: `name` 2–50 characters; valid email (lowercased); `password` 8–72 characters with at least one lowercase letter, one uppercase letter, and one number.

#### Tasks

All task endpoints require a Bearer token and only operate on the signed-in user's tasks.

| Method   | Path                   | Description                                                                    |
| -------- | ---------------------- | ------------------------------------------------------------------------------ |
| `GET`    | `/api/tasks`           | List tasks with search, filters, sort, and pagination.                         |
| `POST`   | `/api/tasks`           | Create a task. Required: `title`, `dueDate`. Optional: `description`, `status`, `priority`. Returns `201`. |
| `GET`    | `/api/tasks/summary`   | Aggregation: task counts per status for the signed-in user.                    |
| `GET`    | `/api/tasks/:id`       | Fetch one task. `404` if it does not exist or belongs to another user.         |
| `PATCH`  | `/api/tasks/:id`       | Update any subset of `title`, `description`, `status`, `priority`, `dueDate`. At least one field is required. |
| `DELETE` | `/api/tasks/:id`       | Delete a task.                                                                 |

**Task fields**

| Field         | Type   | Rules                                                                                     |
| ------------- | ------ | ----------------------------------------------------------------------------------------- |
| `title`       | string | Required on create. Trimmed, 1–100 characters.                                            |
| `description` | string | Optional (default `""`). Trimmed, up to 2000 characters.                                  |
| `status`      | string | One of `todo`, `in_progress`, `done` (default `todo`).                                    |
| `priority`    | string | One of `low`, `medium`, `high` (default `medium`).                                        |
| `dueDate`     | string | Required on create. Must be a real calendar date in `YYYY-MM-DD` form (e.g. `2026-02-30` is rejected). Stored as UTC midnight and returned as `YYYY-MM-DD`. |

**List query parameters (`GET /api/tasks`)**

| Parameter  | Default | Rules                                                                                  |
| ---------- | ------- | -------------------------------------------------------------------------------------- |
| `search`   | —       | Case-insensitive substring match on `title` (max 100 characters; regex characters are escaped and matched literally). |
| `status`   | —       | `todo`, `in_progress`, or `done`.                                                       |
| `priority` | —       | `low`, `medium`, or `high`.                                                             |
| `order`    | `asc`   | `asc` (earliest due date first) or `desc` (latest first). Ties are broken by `_id` for stable pagination. |
| `page`     | `1`     | Positive integer.                                                                      |
| `limit`    | `10`    | Integer from 1 to 100.                                                                 |

Unknown body or query fields are rejected with `400` rather than silently ignored.

**Summary (`GET /api/tasks/summary`)**

Runs a MongoDB aggregation pipeline: `$match` on the signed-in owner, then `$group` by `status` and `$sum: 1`. Missing statuses are returned as `0`, and `total` is the sum of all three.

```json
{
  "data": { "todo": 6, "in_progress": 3, "done": 4, "total": 13 }
}
```

#### Health

| Method | Path          | Auth   | Description                                                          |
| ------ | ------------- | ------ | -------------------------------------------------------------------- |
| `GET`  | `/api/health` | Public | `{ "data": { "status": "ok", "database": "connected" | "disconnected" } }` |

### Quick examples

```bash
# Register and capture the token (requires jq)
TOKEN=$(curl -s -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Asha Verma","email":"asha@example.com","password":"StrongPass1"}' \
  | jq -r '.data.token')

# Create a task
curl -s -X POST http://localhost:5000/api/tasks \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Prepare demo","description":"Walk through the filters","priority":"high","dueDate":"2026-12-31"}'

# List high-priority tasks containing "demo", sorted by due date descending, page 1
curl -s "http://localhost:5000/api/tasks?search=demo&priority=high&order=desc&page=1&limit=10" \
  -H "Authorization: Bearer $TOKEN"

# Update only the status
curl -s -X PATCH http://localhost:5000/api/tasks/<TASK_ID> \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"done"}'

# Status summary
curl -s http://localhost:5000/api/tasks/summary -H "Authorization: Bearer $TOKEN"

# Delete
curl -s -X DELETE http://localhost:5000/api/tasks/<TASK_ID> -H "Authorization: Bearer $TOKEN"
```

### Status codes and errors

| Status | When it happens                                                                                          |
| ------ | -------------------------------------------------------------------------------------------------------- |
| `400`  | Validation failed (`errors` lists each field and message), malformed JSON, or an invalid task id.         |
| `401`  | Missing, invalid, or expired token; wrong email/password on login.                                        |
| `403`  | Browser request origin is neither same-origin nor listed in `CLIENT_ORIGIN`.                               |
| `404`  | Unknown route, or a task that does not exist or is not owned by the signed-in user.                       |
| `409`  | Email already registered.                                                                                  |
| `500`  | Unexpected server error (generic message; details are logged server-side).                                |
| `503`  | MongoDB is unreachable (generic message; details are logged server-side).                                  |

Example validation error:

```json
{
  "message": "Validation failed.",
  "errors": [
    { "field": "title", "message": "Title is required." },
    { "field": "dueDate", "message": "Due date must be a valid date in YYYY-MM-DD format." }
  ]
}
```

---

## Database design

Database: `alab_task_tracker` (configurable via `MONGODB_URI`).

### `users` collection

| Field      | Type     | Notes                                                                 |
| ---------- | -------- | --------------------------------------------------------------------- |
| `name`     | String   | Required, 2–50 characters, trimmed.                                   |
| `email`    | String   | Required, lowercase, unique, validated format, max 254 characters.    |
| `password` | String   | Required, bcrypt hash (10 rounds), `select: false` so it is excluded from queries by default. Never returned by the API. |
| `createdAt`, `updatedAt` | Date | Added automatically by Mongoose timestamps.                            |

**Index:** `{ email: 1 }` — unique. Enforces one account per email and makes login lookups fast.

### `tasks` collection

| Field         | Type     | Notes                                                                  |
| ------------- | -------- | ---------------------------------------------------------------------- |
| `owner`       | ObjectId | Required reference to `users._id`. Every query filters by `owner`.     |
| `title`       | String   | Required, trimmed, 1–100 characters.                                   |
| `description` | String   | Trimmed, default `""`, max 2000 characters.                            |
| `status`      | String   | Enum `todo`, `in_progress`, `done`; default `todo`.                    |
| `priority`    | String   | Enum `low`, `medium`, `high`; default `medium`.                        |
| `dueDate`     | Date     | Required, stored as UTC midnight of the `YYYY-MM-DD` value.            |
| `createdAt`, `updatedAt` | Date | Added automatically by Mongoose timestamps.                            |

**Indexes:**

| Name                            | Keys                                                   | Why it exists                                                                 |
| ------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------- |
| `owner_status_priority_dueDate` | `{ owner: 1, status: 1, priority: 1, dueDate: 1, _id: 1 }` | Covers owner-scoped lists filtered by status/priority and sorted by due date, and the per-status summary aggregation (owner is the prefix). |
| `owner_dueDate`                 | `{ owner: 1, dueDate: 1, _id: 1 }`                     | Covers the default owner-scoped list sorted by due date without an in-memory sort. |

`owner` is the prefix of both indexes so every query can start from a single user's data.

---

## Validation and error format

- **Input validation** uses `express-validator` rule sets per route (`server/src/validators/`). Mongoose schemas repeat the constraints as a second line of defense.
- **Unknown fields** in request bodies (including update payloads) and list query strings are rejected with field-level errors.
- **Error handling** is centralized in `server/src/middleware/errorHandler.js`, which produces consistent `{ message, errors? }` responses for validation errors, malformed JSON, invalid ObjectIds, duplicate keys, unknown routes, and unexpected failures.
- **Client-side validation** mirrors the server messages for login, registration, and the task form, so users get immediate feedback while the server remains the source of truth.
- **Error shape:** `errors` is an array of `{ field, message }`; clients map these onto the matching inputs and show anything else as a form-level alert.

---

## Design and implementation decisions

### Backend

- **Owner-scoped queries instead of role checks.** Every task query includes `owner: req.user._id`. Another user's task returns `404` (not `403`), which avoids leaking whether a task id exists.
- **Passwords.** bcryptjs with 10 rounds; hashing happens in a Mongoose `pre('save')` hook only when the password changes. The password field is `select: false` and a `toPublicJSON()` helper shapes user responses so hashes never leave the server.
- **JWT.** Tokens are signed with `JWT_SECRET` (validated to be at least 32 characters at startup), carry an issuer and expiry (`JWT_EXPIRES_IN`, default `1d`), and identify the user by subject id. The auth middleware verifies the token and reloads the user, so deleted accounts lose access immediately.
- **Login doesn't reveal which emails exist.** Wrong email and wrong password both return `401 Invalid email or password.`
- **Date-only due dates.** Accepting `YYYY-MM-DD` strings (not full timestamps) avoids timezone surprises: the date is stored at UTC midnight and serialized back with `toISOString().slice(0, 10)`, so a task due on the 31st always displays as the 31st regardless of the viewer's timezone.
- **Search is safe.** User search text is trimmed, limited to 100 characters, and regex-escaped before the case-insensitive `$regex` query, so characters like `.` or `(` match literally and cannot cause ReDoS.
- **Stable pagination.** Sorting uses `{ dueDate, _id }` so items with the same due date have a deterministic order across pages. `limit` is capped at 100. When no tasks match, `totalPages` is `0`; the client normalizes this when stepping back from an empty page.
- **Aggregation with zero-filling.** The summary endpoint groups by status and fills missing statuses with `0`, returning a stable shape the UI can rely on. It always ignores list filters and summarizes all of the user's tasks.
- **HTTP hardening.** `helmet` headers, `x-powered-by` disabled, a CORS allowlist via `CLIENT_ORIGIN` plus automatic same-origin allowance, and a 100 kB JSON body limit. Same-origin is derived from the request's `Host` and protocol (using `X-Forwarded-Host` / `X-Forwarded-Proto` when present), so requests through Vercel's `/api` rewrite work on every deployment and preview URL without maintaining a list of origins.
- **Serverless-ready database connection.** The Mongo connection is established through `connectDatabase()` in a small middleware in `src/app.js`, not only at process startup. Local development still connects once in `src/server.js` before listening; on Vercel the same call ensures a connection on cold starts and reuses it on warm instances. In-flight connection attempts are shared, and unreachable-database errors return `503`.
- **Seeding is explicit and safe.** Required seed credentials come from the environment; the seeder validates them before touching the database, only replaces the sample user's tasks, and never commits or prints a password.

### Frontend

- **Vite proxy, no API base URL.** In development `/api` is proxied to `http://localhost:5000`; on Vercel the top-level `/api/(.*)` rewrite sends it to the `server` service. In both cases fetches are same-origin, and the API client uses relative URLs by default.
- **Fetch wrapper with centralized auth handling.** `src/api/client.js` attaches the bearer token, parses JSON safely, throws a typed `ApiError` (message, field errors, status), and emits an `unauthorized` event on authenticated `401` responses. `AuthProvider` listens for it and clears the session, sending the user back to sign in.
- **Session restore and redirects.** The token is saved in `localStorage` under `alab_task_tracker_token`; on reload, `AuthProvider` calls `/api/auth/me` to restore the user. Protected routes redirect unauthenticated visitors to `/login` and return them to the page they requested after signing in.
- **State structure on the dashboard.** The task list stores the query key it was loaded for; when filters change, the list immediately shows skeletons until the matching response arrives. In-flight requests are cancelled with `AbortController`, so stale responses can't overwrite newer ones.
- **Debounced search.** Typing in the search box waits 320 ms before updating the query and resets to page 1. Filter controls live in the toolbar; clicking a summary card toggles a status filter.
- **Page awareness after deletion.** If the last task on a page is deleted, the dashboard steps back one page; otherwise it refreshes the current page in place and always refreshes the summary.
- **Accessible modal.** The task form and delete confirmation use a portal-rendered dialog with `role="dialog"`, `aria-modal`, labelled title, focus trap, Escape/backdrop close (disabled while a request is in flight), body scroll lock, and focus restoration to the trigger element.
- **Design system.** Warm ivory canvas, deep emerald primary, lime accent, Plus Jakarta Sans variable font, and CSS custom properties in `src/styles/global.css`. The auth page pairs a dark green showcase panel with a white form card; the dashboard uses summary cards, a toolbar, and task cards with status accents and due-date tones (overdue, today, soon).
- **ESLint.** Flat config with the recommended React Hooks and React Refresh rules; components are default exports so fast refresh works.

---

## Tests

The backend test suite uses Node's built-in test runner, Supertest against the Express app, and `mongodb-memory-server` for an isolated in-memory MongoDB instance per test run. No local MongoDB service is required.

Test files run one at a time (`node --test --test-concurrency=1`) so that, on a machine with no cached `mongod` binary yet, the first-run download happens once instead of racing between test files.

```bash
# from the project root
npm test

# or from server/
npm test
```

Current result: **46 passing tests**.

| File                  | Coverage                                                                                                                                                                                                 |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `server/tests/auth.test.js` | 19 tests — registration, duplicate email (case-insensitive), password rules and hashing (hash stored, never returned), unknown field rejection, malformed JSON, login success/failure with identical messages, `/me`, missing/invalid/expired tokens, tokens for deleted users, health route, unknown route, CORS allowlist / same-origin via forwarded headers / cross-origin rejection. |
| `server/tests/tasks.test.js` | 27 tests — create/read/update/delete, defaults, validation errors, unknown/server-managed field rejection, ownership isolation (404 across users), title search (including regex escaping), status/priority filters, due-date sort in both directions, stable pagination and out-of-range pages, combined queries, summary aggregation (including empty accounts), task indexes. |

The frontend is verified with `npm run lint` and `npm run build`, plus manual end-to-end checks against the API.

---

## Unfinished items and future improvements

The required features are complete. The following are deliberate scope limits or possible next steps:

- **Automated frontend tests.** The client has ESLint and a production build check, but no unit or end-to-end test suite (for example Vitest + Testing Library or Playwright).
- **Token storage and refresh.** The JWT is kept in `localStorage` for simplicity. A production app could use short-lived access tokens with refresh rotation in `httpOnly`, `SameSite` cookies plus CSRF protection. There is no "remember me" option or logout-everywhere control.
- **Account management.** No password reset, email verification, profile editing, or account deletion.
- **Auth rate limiting.** Login/register are not rate-limited yet; adding `express-rate-limit` would be a sensible production hardening step.
- **Search at scale.** Title search uses a case-insensitive regex on `title`, which is accurate and safe but not index-assisted. A MongoDB text index (or Atlas Search) would suit very large task lists; search stays title-only by design.
- **Additional task features.** No drag-and-drop reordering, bulk actions, subtasks, tags, attachments, recurring tasks, or real-time sync across tabs/devices. Due dates are calendar dates without times or reminders.
- **Production provisioning and CI.** `vercel.json` and the server entrypoint are ready for Vercel Services, but the Vercel project itself still has to be linked, its environment variables added (`JWT_SECRET`, `MONGODB_URI`), and a reachable MongoDB deployment (for example Atlas) provisioned. Sample data is not seeded automatically on deploy. No Dockerfiles, GitHub Actions workflow, or custom-domain configuration are included, and no deployment has been performed from this environment.
- **Pagination page-size control.** The UI uses 6 tasks per page; the API supports any `limit` from 1 to 100, but there is no page-size selector in the interface yet.
