# EventHub

Final-year project — Leeds Beckett University Production Project.

A full-stack event management platform with a continuous dynamic pricing engine
for small UK event organisers. Tickets adjust in real time based on how full an
event is and how close it is to the event date.

## Tech stack

- **Backend:** Node.js 20 + Express 4
- **Database:** PostgreSQL 16
- **Frontend:** React 18 (Create React App) + Recharts
- **Auth:** JWT
- **Payments:** Stripe Checkout (test mode)
- **AI:** Google Gemini (event-creation assistant)
- **External listings:** Ticketmaster Discovery API
- **Maps:** Leaflet + OpenStreetMap (no API key required)
- **Image hosting:** Cloudinary
- **Email:** Nodemailer (Gmail SMTP)

## Project structure

```
event-management-platform/
├── backend/
│   ├── db/
│   │   ├── schema.sql                # full schema (idempotent)
│   │   ├── migration_add_coords.sql  # lat/lng on existing dbs
│   │   └── migration_add_stripe.sql  # stripe_session_id column
│   ├── scripts/
│   │   └── seed.js                   # seed realistic test data
│   ├── src/
│   │   ├── controllers/              # request handlers
│   │   ├── middleware/               # auth, rate limiting
│   │   ├── models/                   # database queries
│   │   ├── routes/                   # URL -> controller mappings
│   │   ├── services/                 # pricing engine, stripe, gemini
│   │   ├── jobs/                     # 15-minute scheduler
│   │   └── server.js                 # entry point
│   ├── .env.example                  # template
│   └── package.json
└── frontend/
    ├── public/
    ├── src/
    │   ├── api/                      # axios client
    │   ├── components/               # shared UI (EventCard, EventMap, ...)
    │   ├── context/                  # AuthContext
    │   ├── pages/                    # one per route
    │   └── App.js
    └── package.json
```

## Prerequisites

- **Node.js 18+** — https://nodejs.org/
- **PostgreSQL 16 or 18** — https://www.postgresql.org/download/windows/
- **A code editor** — VS Code recommended

## First-time setup (5 minutes)

### 1. Install PostgreSQL

Run the official installer for Windows. During install:
- Set the postgres user password to `postgres123` (or update `DATABASE_URL` in `.env`)
- Leave the port at `5432`
- Don't bother with Stack Builder

### 2. Create the database

Open **SQL Shell (psql)** from the Start menu, press Enter through every prompt, and at the password prompt type your postgres password. Then run:

```sql
CREATE DATABASE eventdb;
\c eventdb
\i 'C:/path/to/event-management-platform/backend/db/schema.sql'
\i 'C:/path/to/event-management-platform/backend/db/migration_add_coords.sql'
\i 'C:/path/to/event-management-platform/backend/db/migration_add_stripe.sql'
```

Verify with `\dt` — you should see 8 tables.

### 3. Set up environment variables

In the `backend/` directory, copy `.env.example` to `.env`:

```bash
cd backend
cp .env.example .env
```

Edit `.env` and fill in the values you have. The minimum to run is:

```
DATABASE_URL=postgresql://postgres:postgres123@localhost:5432/eventdb
JWT_SECRET=any_long_random_string
FRONTEND_URL=http://localhost:3000
```

Optional integrations (the app starts without them but specific features are disabled):
- `STRIPE_SECRET_KEY` — get a free test key at https://dashboard.stripe.com/test/apikeys (paid bookings won't work without this)
- `GEMINI_API_KEY` — get a free key at https://aistudio.google.com (AI generator won't work without this)
- `TICKETMASTER_API_KEY` — get a free key at https://developer.ticketmaster.com (external events tab won't populate)
- `CLOUDINARY_*` — get a free account at https://cloudinary.com (image upload won't work)
- `EMAIL_USER`/`EMAIL_PASS` — Gmail App Password (booking confirmation email won't send)

### 4. Install dependencies

In the project root, install dependencies for both halves:

```bash
cd backend
npm install

cd ../frontend
npm install
```

### 5. Seed the database with test data (optional)

A re-runnable seed script creates 13 users, 11 events covering every pricing tier, and ~180 ticket bookings:

```bash
cd backend
node scripts/seed.js
```

Default password for every seeded user is `password123`. The admin account is `kinshipbhagat@gmail.com`.

## Running the app

You need two terminals — one for backend, one for frontend.

### Terminal 1 — Backend

```bash
cd backend
npm run dev
```

Backend starts on **http://localhost:5000**. You should see:

```
running on port 5000
scheduler started - pricing recalc + pending cleanup every 15 minutes
postgres connected
```

### Terminal 2 — Frontend

```bash
cd frontend
npm start
```

Frontend opens automatically at **http://localhost:3000**.

## Running in VS Code

1. Open the `event-management-platform/` folder in VS Code (File > Open Folder).
2. Open the integrated terminal: **`Ctrl+`** (backtick).
3. Click the **`+`** button next to the terminal tab to add a second terminal.
4. In terminal 1: `cd backend && npm run dev`
5. In terminal 2: `cd frontend && npm start`

Both terminals stay running side-by-side.

## Recommended VS Code extensions

- **ESLint** (dbaeumer.vscode-eslint) — JS linting
- **Prettier** (esbenp.prettier-vscode) — code formatting
- **PostgreSQL** (ms-ossdata.vscode-pgsql) — query the database from inside VS Code
- **Thunder Client** (rangav.vscode-thunder-client) — Postman alternative inside VS Code
- **GitLens** (eamodio.gitlens) — git history inside the editor
- **Path Intellisense** (christian-kohler.path-intellisense) — autocomplete for file paths

## Common test credentials

| Role | Email | Password |
|---|---|---|
| Admin | kinshipbhagat@gmail.com | password123 |
| Organiser | sarah.mitchell@leedstech.org | password123 |
| Organiser | james@northcomedy.co.uk | password123 |
| Organiser | priya@yorkshireyoga.co.uk | password123 |
| Organiser | marcus@craftbrews.uk | password123 |
| Attendees | aanya.patel@gmail.com (+7 more) | password123 |

## Stripe test card

Card number: `4242 4242 4242 4242`
Expiry: any future date (e.g. `12/30`)
CVC: any 3 digits (e.g. `123`)
Postcode: any value

## Stopping the app

In each terminal, press `Ctrl+C` to stop the running process.

## Troubleshooting

**Backend can't connect to the database**
Check the password in `DATABASE_URL` matches what you set during PostgreSQL install. Confirm the service is running: open Services, find `postgresql-x64-XX`, ensure status is Running.

**Port 5000 already in use**
Another process is listening. Either stop it, or change `PORT` in `backend/.env` and `baseURL` in `frontend/src/api/axios.js` to something else (e.g. 5001).

**AI generator returns "AI is busy right now"**
The Gemini free tier has a daily quota of around 1,500 requests per day per model. Wait until the next day for the reset, switch to a different model name in `backend/src/services/aiService.js` (e.g. `gemini-2.5-flash`), or generate a new API key.

**Stripe Checkout returns "payment is not configured"**
Your `STRIPE_SECRET_KEY` is missing or still set to a placeholder. Get a free test key at https://dashboard.stripe.com/test/apikeys and put it in `.env`.

**`schema.sql` errors on first run**
The schema file is idempotent (`CREATE TABLE IF NOT EXISTS`). If you see "column already exists" warnings on the migration files, those are also expected — they say `ADD COLUMN IF NOT EXISTS`.

## Production-readiness gaps (acknowledged)

This is a Level 6 academic project, not a production system. Known limitations:

- Stripe runs in **test mode only** (no real charges)
- No automated test suite — testing was performed manually
- Email is non-blocking — failures are logged but don't fail the booking
- Rate limiter is in-memory — would need Redis for multi-process deployment
- No refund/cancellation flow — waitlist does not auto-promote on cancellations

These are discussed in detail in Chapter 6 of the project report.
