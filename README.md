# Prince White Photography Studio 🎬

Full-stack booking and portfolio platform for Prince White Photography Studio, Lagos.

## Tech Stack

| Layer     | Stack                                                              |
| --------- | ------------------------------------------------------------------ |
| Frontend  | React 19, Vite 6, Tailwind CSS v4, TanStack Query 5, Zustand, Framer Motion |
| Backend   | Node 20.19+, Express 5, Mongoose 9                                 |
| Database  | MongoDB (Atlas)                                                    |
| Media     | Cloudinary                                                         |
| Notifications | Brevo or SMTP (email) + Twilio (WhatsApp)                      |
| Hosting   | Render (static site + API) · Atlas (database)                      |

---

## Repository layout

This is a **single repository with two independently deployed apps**:

```
pwps/
├── frontend/          → Render static site, https://www.princewhite.art
├── backend/           → Render web service, https://pwps.onrender.com
├── render.yaml        → Render Blueprint for the backend only
└── .github/workflows/ → daily job that wakes the API so it sends reminders
```

Neither service builds the other. See [Deployment](#deployment).

---

## Local development

You need **Node 20.19+** and a MongoDB connection string (Atlas is fine).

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
demo services with example packages and extras, bookings with payments, two photo
galleries, placeholder images and a blog post. A stand-in answers instead of
Cloudinary, and no email or WhatsApp message is sent. Credentials are printed on
start. Nothing persists between runs. The demo prices are made up; the real ones
are entered in Admin → Services.

> `npm run dev` uses the database in `.env`. If that is the live one, use this
> demo server to try things out.

### Useful scripts

| Location   | Command          | Does                                                        |
| ---------- | ---------------- | ----------------------------------------------------------- |
| `backend`  | `npm run dev`    | API with file watching                                       |
| `backend`  | `npm run seed`   | Idempotent seed — safe to re-run, never overwrites live data |
| `backend`  | `npm test`       | End-to-end API suites against an in-memory MongoDB           |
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
ones are `MONGODB_URI`, `JWT_SECRET` and `FRONTEND_URL`; Cloudinary, email and
Twilio are optional and their features degrade gracefully when unset. Do **not**
set `PORT` — Render injects it.

Once it's live, note the URL. The studio's is `https://pwps.onrender.com`.

Seed the production database once, from the Render **Shell** tab:

```bash
npm run seed
```

### 3. Frontend → Render static site

The studio's static site lives in a second Render account, apart from the API.
New → Static Site → connect the repo, then set:

| Setting           | Value                          |
| ----------------- | ------------------------------ |
| Root Directory    | `frontend`                     |
| Build Command     | `npm ci && npm run build`      |
| Publish Directory | `dist`                         |
| Rewrite           | `/*` → `/index.html`           |
| Custom domain     | `www.princewhite.art` (the bare domain redirects to it) |

The security and cache headers are the ones listed in `frontend/vercel.json`; enter
them under **Headers**. That file is otherwise unused: it is from the earlier
hosting on Vercel.

Add the environment variables:

```
VITE_API_URL = https://pwps.onrender.com/api
NODE_VERSION = 24
```

> The `/api` suffix matters — the client appends paths like `/services` to it.
> `VITE_*` values are baked in at build time, so changing it needs a redeploy.

### 4. Point the API back at the frontend (CORS)

On the API service, set `FRONTEND_URL` to every domain the site is opened on,
comma-separated:

```
FRONTEND_URL=https://www.princewhite.art,https://princewhite.art
```

No trailing slashes. Any origin not in this list is rejected by CORS.

### How the two stay out of each other's way

Each service has its own Root Directory, and Render only deploys a service when a
commit touches files under it.

Push once; at most one service rebuilds, and a commit touching both rebuilds both.

### Free-plan cold starts

Render's free web services sleep after ~15 minutes idle and take 30–60s to wake,
so the first page load after a quiet spell is slow. A paid instance never sleeps.

### Email on the free plan

Render's free web services can't send on the SMTP ports (25, 465, 587), so `SMTP_*`
only works there on a paid instance. On the free plan set `BREVO_API_KEY` instead:
[Brevo](https://www.brevo.com) takes email over the web, and its free plan sends 300 a
day. Set `EMAIL_FROM` to a sender or domain verified there.

Brevo can refuse servers it doesn't recognise, and Render's address changes. So copy the
API's ranges (Render → Connect → Outbound) into Brevo's Settings → Security →
Authorized IPs too. A refusal shows in the API's log as `Brevo answered 401`.

### Session reminders

The API emails clients whose session is today or tomorrow, once each: when it starts
and every hour while it is awake. `.github/workflows/daily-reminders.yml` wakes it at
08:10 Lagos time, so quiet days are covered too. GitHub switches such jobs off after 60
days without a commit; turn it on again under **Actions → Daily reminders**.

---

## Environment variables

Full annotated list: `backend/.env.example` and `frontend/.env.example`.

| Variable        | Where    | Required | Notes                                                  |
| --------------- | -------- | -------- | ------------------------------------------------------ |
| `MONGODB_URI`   | backend  | ✅       | Atlas connection string, database name in the path      |
| `JWT_SECRET`    | backend  | ✅       | 32+ characters; the server refuses to boot otherwise    |
| `FRONTEND_URL`  | backend  | ✅       | Comma-separated allowed origins, no trailing slash      |
| `SITE_URL`      | backend  | —        | Where links in emails lead; default `https://www.princewhite.art` |
| `CLOUDINARY_*`  | backend  | —        | Media uploads return 503 until set                      |
| `BREVO_API_KEY` | backend  | —        | Email over the web, used instead of `SMTP_*`            |
| `SMTP_*`        | backend  | —        | Emails are skipped with a warning when neither is set   |
| `TWILIO_*`      | backend  | —        | WhatsApp alerts are skipped when unset                  |
| `VITE_API_URL`  | frontend | ✅ (prod) | e.g. `https://pwps.onrender.com/api`                   |

Configuration is validated with Zod at startup, so a missing or malformed value
fails immediately with a readable message instead of surfacing mid-request.

---

## API

All routes are under `/api`. `GET /api/health` reports database connectivity and
is what Render's health check uses.

| Area         | Public                                                          | Admin                                                            |
| ------------ | --------------------------------------------------------------- | ---------------------------------------------------------------- |
| Auth         | `POST /auth/register`, `POST /auth/login`                        | —                                                                |
| Bookings     | `GET /bookings/calendar/:month`, `/bookings/slots/:date`, `POST /bookings`, `GET /bookings/ref/:ref`, `POST /bookings/ref/:ref/move` | `GET /bookings/admin`, `PUT /bookings/admin/:id/status`, `POST/DELETE /bookings/admin/:id/payments` |
| Extras       | `GET /extras`                                                    | `GET /extras/admin/all`, `POST/PUT/DELETE /extras`               |
| Photo links  | `GET /deliveries/open/:token`, `POST` the same with the access code | `/deliveries/admin`: gallery + photo CRUD, `POST …/:id/uploads`, `POST …/:id/email` |
| Services     | `GET /services`, `GET /services/:slug`                           | `POST/PUT/DELETE /services`                                      |
| Gallery      | `GET /gallery/categories`, `/gallery/featured`, `/gallery/category/:slug` | `POST /gallery/upload`, category + media CRUD            |
| Blog         | `GET /blog`, `/blog/tags`, `/blog/:slug`                         | `GET /blog/admin/all`, `POST/PUT/DELETE /blog`                   |
| Inquiries    | `POST /inquiries`                                                | `GET /inquiries`, `PUT /inquiries/:id/read`                      |
| Availability | `GET /availability/hours`, `/availability/blocked`               | working hours, blocked dates, special prices (`/price-overrides`) |
| Admin        | `GET /admin/public-settings`                                     | `GET /admin/dashboard`, `/admin/performance`, `GET/PUT /admin/settings` |

---

## Notes on the data model

- Booking dates are stored at **UTC midnight** and formatted in UTC everywhere.
  Storing local midnight shifts the day whenever the server's timezone (UTC on
  Render) differs from the studio's (WAT).
- Double bookings are prevented by a **unique partial index** on
  `(scheduledDate, startTime)` for `CONFIRMED` bookings, so two simultaneous
  requests can't both take the same slot. Cancelling frees it again. The server's log
  says at start-up whether every index was built.
- **Packages** (Basic, Standard, …) live inside their service, always sorted
  cheapest first. `POST /bookings` takes a `packageId`, required when the service
  has packages, and the booking keeps its own copy, so later edits never change
  past bookings.
- A package's price replaces the base price. Its coverage hours set the end time
  clients see; the booking still holds only its one-hour start slot.
- **Special prices** (`SlotPriceOverride`) add an amount to one hour on one day, for
  every service and package; below zero they are a discount. A booking keeps it among
  its extras as "Peak time" or "Off-peak discount", also after it moves to another hour.
- A service nobody has booked is deleted for good. One with bookings is only hidden,
  because they point at it.
- Bookings keep a copy of their **extras** and a list of **payments** the studio
  records by hand. There is no online payment: the client's booking page opens
  WhatsApp with the booking filled in, and the studio answers with its bank details.
- At most five **studio shoots** a day (Admin → Settings). Services with "Studio shoot"
  unticked, such as weddings, don't count. Each studio shoot takes a numbered place on
  its day (`studioSeat`), and a second unique index keeps simultaneous bookings from
  taking the same place.
- **Client galleries** are Cloudinary `authenticated` uploads, so their pictures only
  open through signed addresses, which the API gives out for the right access code. A
  closing date shuts the link; the files stay until the gallery is deleted.
- `npm run seed` only inserts what's missing (`$setOnInsert`), so re-running it
  never overwrites prices or hours the studio has edited.

---

## Features

✅ Public portfolio gallery with lightbox (keyboard + linkable category URLs)
✅ 1-hour slot booking with a calendar of free and full days, guest or account
✅ Extras while booking, and a cart with every price and the total before the client books
✅ Payment through WhatsApp; the studio records payments and sends receipts
✅ Clients move their own session within the studio's notice period; email reminders
✅ Private photo galleries for clients: link + access code, closing date, downloads
✅ FAQ and policy pages the studio writes in Admin → FAQ & policies
✅ Packages per service (price, edited pictures, outfits, coverage hours, benefits) to compare and book
✅ Special prices for busy or quiet hours, on top of any service or package
✅ Animated homepage hero that ends on the first featured model photo (Admin → Gallery → star)
✅ Email + WhatsApp notifications on booking and inquiry
✅ Admin: daily schedule, payments, revenue, photo links, gallery uploads, services, extras, blog, inquiries, availability, settings
✅ Admin: change password from Settings
✅ Dark luxury UI (black + gold), responsive, keyboard accessible
