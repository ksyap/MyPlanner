# 2027 Personal Life Planner

A private, calm, tactile single-user personal productivity and life-management web application for **2027**, built to run at **RM0/month** on Cloudflare's free tier (**Cloudflare Workers + Static Assets + D1**).

---

## Core Modules

1. **Today Command Center (`/`)** — Actionable daily execution hub with `Asia/Kuala_Lumpur` (UTC+8) greeting, daily affirmation, interactive 7-day Weekly Strip Navigation (prev/next week + **Jump to Today**), and 7 customizable modules persisted in `settings`: Priorities & Tasks + Time-Block Schedule (with yesterday's unfinished task carryover banner and inline add/edit), Interactive Weekly Habit Grid (`Mon–Sun` one-click check-ins + streaks), Pomodoro Focus Session (`25/5` & `50/10` + task linking), Daily Reflection Preview & quick-capture with direct `/journal?date=` link, Upcoming Events & Malaysian Holidays, Active Goal Progress, and Monthly MYR Financial Snapshot (MTD Spending vs. Budget + Net Savings).
2. **Daily Planner (`/today` & `/day/:date`)** — Time-blocked schedule, Top 3 Daily Priorities (strictly capped at 3/day), full task CRUD with search/filters, Daily Highlights, Tomorrow's Priorities one-click carryover, optimistic UI updates, and `@media print` paper sheet layout.
3. **Calendar (`/calendar`)** — Custom 2027 12-month Yearly Overview grid + FullCalendar Monthly/Weekly/Daily views, colour-coded event CRUD with recurrence (`none`, `daily`, `weekly`, `monthly`, `yearly`), reminder offsets, and pre-seeded **2027 Malaysian public holidays** (National + Kuala Lumpur + Selangor) with full edit/toggle UI.
4. **Goals & Resolutions (`/goals`)** — Annual (2027), Quarterly (Q1–Q4), and Monthly goals across Personal, Health, Financial, Learning, and Family categories, with milestone checklists and auto/manual progress calculation.
5. **Habit Tracker (`/habits`)** — Daily & `X times/week` habits, 7 pre-seedable starter habits, Daily Checklist, Weekly Grid, Monthly Consistency Heatmap, current/best streaks (with active-day/week grace periods), and Chart.js 14-day trend charts.
6. **Journal & Reflection (`/journal`)** — Private `YYYY-MM-DD` Markdown entries with Write/Split/Preview toggle (XSS-hardened renderer + DOMPurify), mood (1–5), gratitude items, reflections, memorable moments, lessons learned, and keyword/mood/date-range search.
7. **Personal Finance Tracker (`/finance`)** — Native **MYR (`RM`)** stored strictly as integer `sen` (cents), monthly income & expenses, custom categories, monthly category budget caps with utilization alerts, net savings rate, and Chart.js category doughnut & 2027 monthly income-vs-expense charts.
8. **Monthly & 2027 Year-in-Review (`/reviews`)** — Structured Jan–Dec 2027 monthly review templates with live auto-aggregated snapshots and a printable consolidated 2027 Year-in-Review report.
9. **Settings, Security & Backup (`/settings`)** — Single-user PBKDF2-SHA256 passphrase auth, optional Cloudflare Zero Trust Access support, full `.json` backup export, `.csv` exports (Expenses & Tasks), and schema-validated JSON restore with record-count preview.

---

## Architecture & Cost Profile (RM0/month)

- **Monorepo:** `pnpm` workspaces (`packages/shared`, `apps/api`, `apps/web`) with strict TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`).
- **Frontend (`apps/web`):** Vue 3 (`<script setup lang="ts">`), Vite, Tailwind CSS v4, `shadcn-vue`, `lucide-vue-next`, Pinia, Vue Router, FullCalendar v6, Chart.js (`vue-chartjs`), `marked` + `DOMPurify`.
- **Backend (`apps/api`):** Cloudflare Workers + Hono (exporting `AppType` for end-to-end typed Hono RPC), `@hono/zod-validator`, Drizzle ORM (`drizzle-orm/d1`), `drizzle-kit`.
- **Same-Origin Serving:** One Cloudflare Worker serves the built Vue 3 SPA (`apps/web/dist`) via **Workers Static Assets** (`not_found_handling = "single-page-application"`, `run_worker_first = ["/api/*"]`) alongside `/api/*` routes—zero CORS overhead and unlimited free static asset requests.

| Cloudflare Service | Free-Tier Limit | Expected Single-User Usage |
|---|---|---|
| Workers Static Assets | Unlimited requests, 20,000 files, 25 MiB/file | ~15 built SPA files (<2 MB total) |
| Workers Script | 100,000 req/day, 10 ms CPU/req | ~100–500 API requests/day |
| Cloudflare D1 | 5M rows read/day, 100k written/day, 500 MB/DB | <5k reads/day, <10 MB/year |

---

## Prerequisites

- **Node.js** `>= 20` (tested on `v24.16.0`)
- **pnpm** `>= 10` (tested on `10.30.1`)
- A free [Cloudflare](https://dash.cloudflare.com/) account (for production deployment)

---

## Local Development Setup

### 1. Install Dependencies
```bash
pnpm install
```

### 2. Apply Initial D1 Migration Locally
```bash
pnpm db:migrate:local
```

### 3. Configure Local Secrets (Optional)
Copy `.env.example` to `apps/api/.dev.vars` if you want to customize local secrets:
```bash
cp .env.example apps/api/.dev.vars
```
*(In local development mode `APP_ENV="development"`, a dev-only session secret is used automatically if `SESSION_SECRET` is omitted. Never omit `SESSION_SECRET` in production.)*

### 4. Start Dev Servers (API + Frontend)
```bash
pnpm dev
```
- **Frontend (Vite HMR):** `http://127.0.0.1:5173` (proxies `/api/*` to Wrangler on `:8787`)
- **Worker API (Wrangler + Local D1):** `http://127.0.0.1:8787`

On your first visit, the app opens **First-Time Setup** (`/login`): enter your name and passphrase (min 8 characters). This initializes your account, seeds all 21 Malaysian 2027 public holidays (National, KL, Selangor) and 10 default MYR expense categories, and signs you in with an `HttpOnly; SameSite=Strict` session cookie.

---

## Quality Checks & Automated Tests

```bash
# Strict TypeScript check across all 3 packages (including vue-tsc)
pnpm -r typecheck

# Run all Vitest unit, repository, API integration (real SQLite migrations), and Vue UI tests
pnpm -r test

# Build frontend static assets and verify API types
pnpm build
```

---

## Production Deployment to Cloudflare Workers + D1

### 1. Authenticate Wrangler
```bash
pnpm --filter @myplanner/api exec wrangler login
```

### 2. Create the Production D1 Database
```bash
pnpm --filter @myplanner/api exec wrangler d1 create myplanner-2027-db
```
Copy the returned `database_id` into `apps/api/wrangler.toml`:
```toml
[[d1_databases]]
binding = "DB"
database_name = "myplanner-2027-db"
database_id = "<YOUR_PRODUCTION_DATABASE_ID>"
migrations_dir = "migrations"

[vars]
APP_ENV = "production"
DEFAULT_TIMEZONE = "Asia/Kuala_Lumpur"
CF_ACCESS_ENABLED = "false"
```

### 3. Apply Remote D1 Migrations
```bash
pnpm db:migrate:remote
```

### 4. Set Required Production Secrets
Generate a strong random secret (e.g., `openssl rand -hex 32`) and upload it to Cloudflare Workers:
```bash
pnpm --filter @myplanner/api exec wrangler secret put SESSION_SECRET
```
*(Optional)* To also allow bootstrapping via environment secret instead of the first-run UI, you may set `APP_PASSPHRASE` via `wrangler secret put APP_PASSPHRASE`.

### 5. Build & Deploy (Same-Origin Worker + Static Assets)
```bash
pnpm deploy
```
This builds `apps/web/dist` and deploys the Worker + static assets together in a single command.

### Optional: Layering Cloudflare Zero Trust Access (Free up to 50 Users)
1. In Cloudflare Zero Trust Dashboard, create a Self-Hosted Application protecting your Worker domain with an Allow policy for your personal email.
2. In `apps/api/wrangler.toml`, set `CF_ACCESS_ENABLED = "true"`.
3. Store your email as a secret:
   ```bash
   pnpm --filter @myplanner/api exec wrangler secret put CF_ACCESS_ALLOWED_EMAIL
   ```
4. Re-deploy with `pnpm deploy`. Your Worker will then accept authenticated `Cf-Access-Authenticated-User-Email` headers alongside your fallback passphrase login.

---

## Backup & Data Protection

### In-App Export & Restore
Navigate to **Settings & Backup (`/settings`)** to:
- Download a complete versioned `.json` backup (excludes passphrase hashes/salts).
- Export **Expenses** or **Tasks** as RFC-4180 `.csv` files (with formula-injection neutralization).
- Validate, preview record counts, and restore from any `.json` backup.

### Manual Off-Platform D1 SQL Dump
```bash
pnpm --filter @myplanner/api exec wrangler d1 export myplanner-2027-db --remote --output="./backup-myplanner-$(date +%Y-%m-%d).sql"
```

### Automated Scheduled Off-Platform Backups (GitHub Actions)
Add `CLOUDFLARE_API_TOKEN` (with D1 Read permission) and `CLOUDFLARE_ACCOUNT_ID` to your private GitHub repository secrets, then save the following as `.github/workflows/d1-backup.yml`:

```yaml
name: Weekly Cloudflare D1 Backup

on:
  schedule:
    - cron: '0 19 * * 0' # Every Monday 03:00 MYT (Sunday 19:00 UTC)
  workflow_dispatch:

jobs:
  backup:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with:
          version: 10
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - name: Export D1 SQL snapshot
        env:
          CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
        run: |
          mkdir -p backups
          pnpm --filter @myplanner/api exec wrangler d1 export myplanner-2027-db --remote --output="backups/myplanner-2027-$(date +%Y-%m-%d).sql"
          gzip "backups/myplanner-2027-$(date +%Y-%m-%d).sql"
      - name: Upload compressed backup artifact (90-day retention)
        uses: actions/upload-artifact@v4
        with:
          name: myplanner-d1-backup-${{ github.run_id }}
          path: backups/*.sql.gz
          retention-days: 90
```

---

## Database Schema Changes (Drizzle Kit)

Whenever you modify `apps/api/src/db/schema.ts`:
```bash
pnpm db:generate        # Generates a new SQL file under apps/api/migrations/
pnpm db:migrate:local   # Applies to local Wrangler D1
pnpm db:migrate:remote  # Applies to production Cloudflare D1
```
