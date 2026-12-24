# Prince White Photography Studio 🎬

Full-stack booking and portfolio platform for Prince White Photography Studio, Lagos.

## Tech Stack

| Layer     | Stack                                                              |
| --------- | ------------------------------------------------------------------ |
| Frontend  | React 19, Vite 6, Tailwind CSS v4, TanStack Query 5, Zustand, Framer Motion |
| Backend   | Node 20+, Express 5, Mongoose 8                                    |
| Database  | MongoDB (Atlas)                                                    |
| Media     | Cloudinary                                                         |
| Notifications | Nodemailer (email) + Twilio (WhatsApp)                         |
| Hosting   | Vercel (frontend) · Render (backend) · Atlas (database)            |

---

## Repository layout

This is a **single repository with two independently deployed apps**:

```
pwps/
├── frontend/          → deployed to Vercel   (vercel.json lives here)
├── backend/           → deployed to Render   (render.yaml at the repo root)
└── render.yaml        → Render Blueprint, pinned to rootDir: backend
```

Neither service builds the other. See [Deployment](#deployment).

---

## Local development

You need **Node 20+** and a MongoDB connection string (Atlas is fine).

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # fill in MONGODB_URI and JWT_SECRET at minimum
npm run seed              # creates the admin user, services, categories, hours
npm run dev               # http://localhost:5050
```

The seed prints a generated admin password **once** — save it. Set
`SEED_ADMIN_PASSWORD` in `.env` first if you'd rather choose it yourself. Either
way it can be changed later from **Admin → Settings → Change password**.

> Local API runs on **5050**: macOS uses ports 5000 and 5001 for AirPlay Receiver.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev               # http://localhost:5173
```

In development Vite proxies `/api` → `http://localhost:5050`, so no
`VITE_API_URL` is needed. Admin panel: <http://localhost:5173/admin>.

### No MongoDB installed?

```bash
cd backend
node tests/dev-server.mjs
```

Boots the API on 5050 against a throwaway in-memory MongoDB, pre-seeded with
demo services with example packages, categories, placeholder images and a blog
post. Credentials are printed on start. Nothing persists between runs. The demo
package prices are made up; the real ones are entered in Admin → Services.

### Useful scripts

| Location   | Command          | Does                                                        |
| ---------- | ---------------- | ----------------------------------------------------------- |
| `backend`  | `npm run dev`    | API with file watching                                       |
| `backend`  | `npm run seed`   | Idempotent seed — safe to re-run, never overwrites live data |
| `backend`  | `npm test`       | End-to-end API suite against an in-memory MongoDB            |
| `backend`  | `npm run lint`   | ESLint                                                       |
| `frontend` | `npm run dev`    | Vite dev server                                              |
| `frontend` | `npm run build`  | Production build to `dist/`                                  |
| `frontend` | `npm run lint`   | ESLint (React, hooks, jsx-a11y)                              |

---

## Deployment

The two apps live in one repo and deploy separately. Each host is told which
folder is its root, and to skip builds for commits that don't touch it — so a
frontend commit never redeploys the API, and vice versa.

Deploy in this order: **database → backend → frontend → back to the backend for CORS.**

### 1. MongoDB Atlas

1. Create a cluster, then **Database → Connect → Drivers** and copy the URI.
2. Put the database name in the path:
   `mongodb+srv://joe:<password>@cluster0.fczza.mongodb.net/pwps?retryWrites=true&w=majority`
3. **Network Access → Add IP Address → Allow access from anywhere (`0.0.0.0/0`)**.
   Render's free plan has no static outbound IP to allowlist.

### 2. Backend → Render

**Option A — Blueprint (uses the committed `render.yaml`):**
New → Blueprint → pick this repo → Apply. It creates the service with
`rootDir: backend` and generates `JWT_SECRET` for you.

**Option B — manual:** New → Web Service → connect the repo, then set:

| Setting        | Value       |
| -------------- | ----------- |
| Root Directory | `backend`   |
| Build Command  | `npm ci`    |
| Start Command  | `npm start` |
| Health Check   | `/api/health` |

Then add the environment variables from `backend/.env.example`. The required
ones are `MONGODB_URI`, `JWT_SECRET` and `FRONTEND_URL`; Cloudinary, SMTP and
Twilio are optional and their features degrade gracefully when unset. Do **not**
set `PORT` — Render injects it.

Once it's live, note the URL: `https://pwps-api.onrender.com`.

Seed the production database once, from the Render **Shell** tab:

```bash
npm run seed
```

### 3. Frontend → Vercel

Add New → Project → import this repo, then:

| Setting            | Value      |
| ------------------ | ---------- |
| **Root Directory** | `frontend` |
| Framework Preset   | Vite       |

Leave build/output settings alone — `frontend/vercel.json` supplies them.

Add one environment variable (Production **and** Preview):

```
VITE_API_URL = https://pwps-api.onrender.com/api
```

> The `/api` suffix matters — the client appends paths like `/services` to it.
> `VITE_*` values are baked in at build time, so changing it needs a redeploy.

### 4. Point the API back at the frontend (CORS)

On Render, set `FRONTEND_URL` to your Vercel domains, comma-separated:

```
FRONTEND_URL=https://princewhitestudio.vercel.app,https://princewhitestudio.com
```

No trailing slashes. Any origin not in this list is rejected by CORS. To let
Vercel preview deployments call the API too, add those URLs as well.

### How the two stay out of each other's way

- **Vercel** — Root Directory `frontend` scopes the build; `ignoreCommand` in
  `frontend/vercel.json` runs `git diff --quiet HEAD^ HEAD .` and exits 0 (skip)
  when the commit changed nothing in `frontend/`.
- **Render** — `rootDir: backend` scopes the build, and `buildFilter.paths`
  restricts auto-deploys to commits touching `backend/`.

Push once; at most one service rebuilds, and a commit touching both rebuilds both.

### Free-plan cold starts

Render's free web services sleep after ~15 minutes idle and take 30–60s to wake,
so the first page load after a quiet spell is slow. Either upgrade to a paid
instance or ping `/api/health` on a schedule to keep it warm.

---

## Environment variables

Full annotated list: `backend/.env.example` and `frontend/.env.example`.

| Variable        | Where    | Required | Notes                                                  |
| --------------- | -------- | -------- | ------------------------------------------------------ |
| `MONGODB_URI`   | backend  | ✅       | Atlas connection string, database name in the path      |
| `JWT_SECRET`    | backend  | ✅       | 32+ characters; the server refuses to boot otherwise    |
| `FRONTEND_URL`  | backend  | ✅       | Comma-separated allowed origins, no trailing slash      |
| `CLOUDINARY_*`  | backend  | —        | Media uploads return 503 until set                      |
| `SMTP_*`        | backend  | —        | Emails are skipped with a warning when unset            |
| `TWILIO_*`      | backend  | —        | WhatsApp alerts are skipped when unset                  |
| `VITE_API_URL`  | frontend | ✅ (prod) | e.g. `https://pwps-api.onrender.com/api`               |

Configuration is validated with Zod at startup, so a missing or malformed value
fails immediately with a readable message instead of surfacing mid-request.

---

## API

All routes are under `/api`. `GET /api/health` reports database connectivity and
is what Render's health check uses.

| Area         | Public                                                          | Admin                                                            |
| ------------ | --------------------------------------------------------------- | ---------------------------------------------------------------- |
| Auth         | `POST /auth/register`, `POST /auth/login`                        | —                                                                |
| Bookings     | `GET /bookings/slots/:date`, `POST /bookings`, `GET /bookings/ref/:ref` | `GET /bookings/admin`, `PUT /bookings/admin/:id/status`    |
| Services     | `GET /services`, `GET /services/:slug`                           | `POST/PUT/DELETE /services`                                      |
| Gallery      | `GET /gallery/categories`, `/gallery/featured`, `/gallery/category/:slug` | `POST /gallery/upload`, category + media CRUD            |
| Blog         | `GET /blog`, `/blog/tags`, `/blog/:slug`                         | `GET /blog/admin/all`, `POST/PUT/DELETE /blog`                   |
| Inquiries    | `POST /inquiries`                                                | `GET /inquiries`, `PUT /inquiries/:id/read`                      |
| Availability | `GET /availability/hours`, `/availability/blocked`               | working hours, blocked dates, slot price overrides               |
| Admin        | `GET /admin/public-settings`                                     | `GET /admin/dashboard`, `GET/PUT /admin/settings`                |

---

## Notes on the data model

- Booking dates are stored at **UTC midnight** and formatted in UTC everywhere.
  Storing local midnight shifts the day whenever the server's timezone (UTC on
  Render) differs from the studio's (WAT).
- Double bookings are prevented by a **unique partial index** on
  `(scheduledDate, startTime)` for `CONFIRMED` bookings, so two simultaneous
  requests can't both take the same slot. Cancelling frees it again.
- **Packages** (Basic, Standard, …) live inside their service, always sorted
  cheapest first. `POST /bookings` takes a `packageId`, required when the service
  has packages, and the booking keeps its own copy, so later edits never change
  past bookings.
- A package's price replaces the base price and any slot override. Its coverage
  hours set the end time clients see; the booking still holds only its one-hour
  start slot.
- `npm run seed` only inserts what's missing (`$setOnInsert`), so re-running it
  never overwrites prices or hours the studio has edited.

---

## Features

✅ Public portfolio gallery with lightbox (keyboard + linkable category URLs)
✅ 1-hour slot booking with live availability, guest or account
✅ Packages per service (price, edited pictures, outfits, coverage hours, benefits) to compare and book
✅ Service pricing with per-slot overrides for services without packages
✅ Animated homepage hero that ends on the first featured model photo (Admin → Gallery → star)
✅ Email + WhatsApp notifications on booking and inquiry
✅ Admin: bookings, gallery uploads, services, blog, inquiries, availability, settings
✅ Admin: change password from Settings
✅ Dark luxury UI (black + gold), responsive, keyboard accessible
