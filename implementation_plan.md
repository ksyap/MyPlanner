# 2027 Personal Life Planner — Phase 0: Architecture & Implementation Plan

> [!IMPORTANT]
> **Phase 0 Deliverable (No Code Written Yet).** This document establishes the complete architecture, Cloudflare free-tier compatibility verification, monorepo layout, database schema, security design, edge-case mitigations, and phased delivery plan. Once approved, we will execute strictly one phase at a time starting with **Phase 1**.

---

## 1. Local Environment & Platform Compatibility Verification

### Local Toolchain (Verified)
- **Workspace:** `c:\Yap\Projects\MyPlanner` (clean directory)
- **Node.js:** `v24.16.0`
- **pnpm:** `10.30.1`
- **Git:** `2.51.0`

### Cloudflare Free-Tier Compatibility (RM0/month Target)
All chosen services run natively on Cloudflare's free tier with substantial headroom for single-user personal usage:

| Service | Free-Tier Limit | Expected Single-User Usage | Headroom |
|---|---|---|---|
| **Workers Static Assets** | Unlimited static requests, up to 20,000 files, 25 MiB/file | ~30–50 built SPA assets (~1–2 MB total) | Unlimited / >99% free |
| **Workers Script Invocations** | 100,000 req/day, 10 ms CPU/req, 128 MB RAM | ~100–500 API calls/day | >99.5% free |
| **Cloudflare D1** | 5M rows read/day, 100k rows written/day, 500 MB/DB (5 GB total), 50 queries/invocation | <5k reads/day, <500 writes/day, <10 MB/year | >99% free |

### Same-Origin Workers Static Assets + Hono + D1 + Drizzle Architecture
We will serve the built Vue 3 SPA and Hono API from **one Cloudflare Worker on the same origin** (eliminating CORS configuration and preflight latency):

- **`wrangler.toml` (in `apps/api`)**:
  ```toml
  [assets]
  directory = "../web/dist"
  binding = "ASSETS"
  not_found_handling = "single-page-application"
  run_worker_first = ["/api/*"]
  ```
- **Request Routing Flow:**
  1. Static assets (`/assets/*`, `/favicon.svg`, etc.) are served directly by Cloudflare's edge asset layer at **zero Worker invocation cost**.
  2. Client-side Vue Router paths (`/today`, `/calendar`, `/finance`, etc.) automatically fall back to `index.html` (`200 OK`) via `not_found_handling = "single-page-application"`.
  3. `/api/*` requests bypass asset lookup via `run_worker_first = ["/api/*"]` and execute the Hono Worker with the `DB` (D1) binding.
- **Local Dev Workflow:**
  - `apps/api` runs via `wrangler dev --port 8787` (backed by local Miniflare D1 SQLite).
  - `apps/web` runs via Vite on `:5173` with a dev proxy forwarding `/api/*` → `http://127.0.0.1:8787`, preserving same-origin cookies and full HMR.
  - Production preview runs the single built Worker serving `../web/dist` + `/api/*`.
- **Drizzle ORM + Hono RPC:**
  - `drizzle-orm/d1` binds directly to `c.env.DB`; `drizzle-kit` generates SQL migrations applied via `wrangler d1 migrations apply`.
  - Hono chains route handlers and exports `export type AppType = typeof apiRoutes`, consumed by `apps/web` via `hc<AppType>('/')` for end-to-end compile-time type safety across params, query strings, JSON bodies, and responses.

---

## 2. Exact Monorepo Folder Structure

```text
MyPlanner/
├── .gitignore
├── .env.example
├── package.json                      # Root scripts (dev, build, typecheck, test, db:*)
├── pnpm-workspace.yaml               # workspaces: ["apps/*", "packages/*"]
├── tsconfig.base.json                # Shared strict TS config (strict: true, noUncheckedIndexedAccess)
├── README.md
│
├── packages/
│   └── shared/                       # @myplanner/shared
│       ├── package.json
│       ├── tsconfig.json
│       └── src/
│           ├── index.ts
│           ├── constants/
│           │   ├── defaults.ts       # Default timezone, currency (MYR), Today widgets, categories
│           │   └── holidays-2027.ts  # Verified 2027 Malaysian National + KL + Selangor holidays
│           ├── dates/
│           │   ├── my-time.ts        # Asia/Kuala_Lumpur (UTC+8) formatting, todayISO(), month/quarter helpers
│           │   ├── recurrence.ts     # Pure recurrence expansion (none/daily/weekly/monthly/yearly)
│           │   └── streaks.ts        # Pure habit streak & completion-rate calculators
│           ├── money/
│           │   └── myr.ts            # Integer sen <-> RM formatting & safe arithmetic
│           └── schemas/
│               ├── common.ts         # ISO date, HH:mm, pagination, IDs
│               ├── auth.ts
│               ├── settings.ts
│               ├── tasks.ts
│               ├── daily-plans.ts
│               ├── events.ts
│               ├── holidays.ts
│               ├── goals.ts
│               ├── habits.ts
│               ├── journal.ts
│               ├── finance.ts
│               ├── reviews.ts
│               └── backup.ts
│
├── apps/
│   ├── api/                          # @myplanner/api (Cloudflare Worker + Hono + D1)
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── wrangler.toml             # D1 binding, static assets, compatibility flags
│   │   ├── drizzle.config.ts
│   │   ├── vitest.config.ts
│   │   ├── migrations/               # Generated SQL migrations (0000_initial.sql, ...)
│   │   └── src/
│   │       ├── index.ts              # Worker entry, Hono app composition, AppType export
│   │       ├── env.ts                # Bindings & Hono Variables types
│   │       ├── db/
│   │       │   ├── index.ts          # Drizzle D1 factory
│   │       │   ├── schema.ts         # All relational Drizzle SQLite tables & indexes
│   │       │   └── seed.ts           # Idempotent 2027 holidays + default categories + settings seeder
│   │       ├── middleware/
│   │       │   ├── auth.ts           # Session cookie + optional Cloudflare Access header guard
│   │       │   ├── security.ts       # CSP, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy
│   │       │   └── error-handler.ts  # Structured JSON error handling
│   │       ├── lib/
│   │       │   ├── crypto.ts         # Web Crypto PBKDF2-SHA256 & HMAC-SHA256 session tokens
│   │       │   └── csv.ts            # RFC-4180 CSV serializer with formula-injection protection
│   │       ├── repositories/         # Pure Drizzle data-access layer (1 file per domain)
│   │       │   ├── settings.repo.ts
│   │       │   ├── tasks.repo.ts
│   │       │   ├── daily-plans.repo.ts
│   │       │   ├── events.repo.ts
│   │       │   ├── holidays.repo.ts
│   │       │   ├── goals.repo.ts
│   │       │   ├── habits.repo.ts
│   │       │   ├── journal.repo.ts
│   │       │   ├── finance.repo.ts
│   │       │   ├── reviews.repo.ts
│   │       │   └── backup.repo.ts
│   │       ├── services/             # Domain orchestration (dashboard, streaks, finance summaries, restore)
│   │       │   ├── dashboard.service.ts
│   │       │   ├── finance.service.ts
│   │       │   ├── reviews.service.ts
│   │       │   └── backup.service.ts
│   │       └── routes/               # Chained Hono routes with @hono/zod-validator
│   │           ├── auth.ts
│   │           ├── settings.ts
│   │           ├── dashboard.ts
│   │           ├── tasks.ts
│   │           ├── daily-plans.ts
│   │           ├── events.ts
│   │           ├── holidays.ts
│   │           ├── goals.ts
│   │           ├── habits.ts
│   │           ├── journal.ts
│   │           ├── finance.ts
│   │           ├── reviews.ts
│   │           └── backup.ts
│   │       └── __tests__/            # Vitest unit, repository, and Hono API route tests
│   │
│   └── web/                          # @myplanner/web (Vue 3 + Vite + Tailwind v4 + shadcn-vue)
│       ├── package.json
│       ├── tsconfig.json
│       ├── vite.config.ts
│       ├── components.json           # shadcn-vue config (Tailwind v4, New York style)
│       ├── index.html
│       └── src/
│           ├── main.ts
│           ├── App.vue
│           ├── style.css             # Tailwind v4 @import, calm neutral CSS vars, @media print rules
│           ├── router/
│           │   └── index.ts          # Routes + auth guard
│           ├── lib/
│           │   ├── api.ts            # Typed Hono RPC client (hc<AppType>) + error interceptor
│           │   ├── utils.ts          # cn() class merger
│           │   └── markdown.ts       # Safe lightweight Markdown renderer (marked + DOMPurify)
│           ├── composables/
│           │   ├── useTheme.ts       # Light/dark theme persistence & system sync
│           │   └── useToast.ts       # Toast notifications
│           ├── stores/               # Pinia stores (optimistic updates where appropriate)
│           │   ├── auth.store.ts
│           │   ├── settings.store.ts
│           │   ├── tasks.store.ts
│           │   ├── daily-plan.store.ts
│           │   ├── calendar.store.ts
│           │   ├── goals.store.ts
│           │   ├── habits.store.ts
│           │   ├── journal.store.ts
│           │   ├── finance.store.ts
│           │   └── reviews.store.ts
│           ├── components/
│           │   ├── ui/               # shadcn-vue primitives (button, card, dialog, input, select, ...)
│           │   ├── layout/           # AppShell, DesktopSidebar, MobileNav, TopBar, ThemeToggle
│           │   ├── shared/           # EmptyState, LoadingSkeleton, ConfirmDialog, MarkdownEditor
│           │   ├── today/            # WeeklyStripNav, TodayExecutionCard, TodayWeeklyHabitGrid, PomodoroFocusCard, DailyReflectionPreviewCard
│           │   ├── daily/            # TimeBlocks, TopPriorities, TaskList, Highlights, Carryover
│           │   ├── calendar/         # FullCalendar wrapper, 2027 Year Grid, EventModal, HolidaysDrawer
│           │   ├── goals/            # GoalCard, GoalFormDialog, MilestoneChecklist
│           │   ├── habits/           # DailyChecklist, WeeklyGrid, MonthlyHeatmap, HabitCharts
│           │   ├── journal/          # JournalEntryEditor, MoodPicker, JournalFilters
│           │   ├── finance/          # FinanceSummaryCards, TransactionTable, BudgetBars, FinanceCharts
│           │   └── reviews/          # MonthlyReviewForm, YearInReviewSummary
│           └── views/
│               ├── LoginView.vue
│               ├── DashboardView.vue
│               ├── DailyPlannerView.vue
│               ├── CalendarView.vue
│               ├── GoalsView.vue
│               ├── HabitsView.vue
│               ├── JournalView.vue
│               ├── FinanceView.vue
│               ├── ReviewsView.vue
│               └── SettingsView.vue
```

---

## 3. Database Schema Design (Cloudflare D1 / Drizzle ORM)

All tables use UUIDv4 text primary keys (`crypto.randomUUID()`), strict `notNull()` defaults where appropriate, UTC ISO-8601 `createdAt` / `updatedAt` timestamps, and `YYYY-MM-DD` strings for calendar dates.

```mermaid
erDiagram
    users ||--o| settings : configures
    tasks ||--o{ daily_time_blocks : schedules
    daily_plans ||--o{ daily_time_blocks : contains
    goals ||--o{ goal_milestones : breaks_into
    habits ||--o{ habit_logs : tracks
    expense_categories ||--o{ expenses : classifies
    expense_categories ||--o{ monthly_budgets : caps
```

| Table | Key Columns & Types | Indexes & Constraints |
|---|---|---|
| `users` | `id`, `displayName`, `passphraseHash`, `passphraseSalt`, `createdAt`, `updatedAt` | Single-user record; PBKDF2-SHA256 hash stored only on server |
| `settings` | `id`, `userId` (FK), `timezone` (`Asia/Kuala_Lumpur`), `currency` (`MYR`), `theme` (`system`/`light`/`dark`), `holidayRegion` (`all`/`kl`/`selangor`), `dailyAffirmationMode`, `dashboardLayoutJson`, `createdAt`, `updatedAt` | Unique `userId` |
| `tasks` | `id`, `title`, `notes`, `priority` (`low`/`medium`/`high`), `category`, `status` (`todo`/`in_progress`/`done`), `scheduledDate` (`YYYY-MM-DD`), `dueDate` (`YYYY-MM-DD`), `isTopPriority` (bool), `topPriorityRank` (`1..3`), `completedAt`, `sortOrder`, `createdAt`, `updatedAt` | Indexes on `(scheduledDate, status)`, `(dueDate)`, `(status, priority)` |
| `daily_plans` | `id`, `date` (`YYYY-MM-DD`, unique), `highlights`, `tomorrowPrioritiesJson`, `notes`, `createdAt`, `updatedAt` | Unique index on `date` |
| `daily_time_blocks` | `id`, `date` (`YYYY-MM-DD`), `startTime` (`HH:mm`), `endTime` (`HH:mm`), `title`, `category`, `taskId` (nullable FK → `tasks.id` `ON DELETE SET NULL`), `completed` (bool), `createdAt`, `updatedAt` | Index on `(date, startTime)` |
| `events` | `id`, `title`, `description`, `category`, `color`, `startDate` (`YYYY-MM-DD`), `endDate` (`YYYY-MM-DD`), `startTime` (`HH:mm` nullable), `endTime` (`HH:mm` nullable), `allDay` (bool), `recurrence` (`none`/`daily`/`weekly`/`monthly`/`yearly`), `recurrenceUntil` (`YYYY-MM-DD` nullable), `reminderMinutes` (int nullable), `location`, `createdAt`, `updatedAt` | Indexes on `(startDate, endDate)`, `(recurrence)` |
| `holidays` | `id`, `date` (`YYYY-MM-DD`), `name`, `region` (`national`/`kl`/`selangor`/`custom`), `isReplacement` (bool), `isObserved` (bool, default `true`), `notes`, `createdAt`, `updatedAt` | Index on `(date)`, `(region, isObserved)` |
| `goals` | `id`, `title`, `description`, `category` (`personal`/`health`/`financial`/`learning`/`family`), `horizon` (`annual`/`quarterly`/`monthly`), `year` (`2027`), `quarter` (`1..4` nullable), `month` (`1..12` nullable), `startDate`, `targetDate`, `status` (`not_started`/`in_progress`/`completed`/`paused`), `progressMode` (`auto`/`manual`), `manualProgress` (`0..100`), `notes`, `createdAt`, `updatedAt` | Indexes on `(horizon, status)`, `(category)` |
| `goal_milestones` | `id`, `goalId` (FK → `goals.id` `ON DELETE CASCADE`), `title`, `completed` (bool), `dueDate`, `sortOrder`, `createdAt`, `updatedAt` | Index on `(goalId, sortOrder)` |
| `habits` | `id`, `name`, `description`, `category`, `color`, `icon`, `frequencyType` (`daily`/`weekly`), `targetPerWeek` (`1..7`), `archived` (bool), `sortOrder`, `createdAt`, `updatedAt` | Index on `(archived, sortOrder)` |
| `habit_logs` | `id`, `habitId` (FK → `habits.id` `ON DELETE CASCADE`), `date` (`YYYY-MM-DD`), `completed` (bool), `count` (int), `note`, `createdAt`, `updatedAt` | Unique index on `(habitId, date)`, index on `(date)` |
| `journal_entries` | `id`, `date` (`YYYY-MM-DD`, unique), `title`, `contentMarkdown`, `mood` (`1..5`), `gratitudeJson` (`string[]`), `reflection`, `memorableMoments`, `lessonsLearned`, `tagsJson` (`string[]`), `createdAt`, `updatedAt` | Unique index on `date`, index on `(mood, date)` |
| `expense_categories` | `id`, `name`, `color`, `icon`, `sortOrder`, `isArchived` (bool), `createdAt`, `updatedAt` | Unique index on `name` |
| `incomes` | `id`, `date` (`YYYY-MM-DD`), `month` (`YYYY-MM`), `source`, `category`, `amountSen` (integer), `notes`, `createdAt`, `updatedAt` | Index on `(month, date)` |
| `expenses` | `id`, `date` (`YYYY-MM-DD`), `month` (`YYYY-MM`), `categoryId` (FK → `expense_categories.id` `ON DELETE RESTRICT`), `description`, `amountSen` (integer), `paymentMethod`, `notes`, `createdAt`, `updatedAt` | Indexes on `(month, categoryId)`, `(date)` |
| `monthly_budgets` | `id`, `month` (`YYYY-MM`), `categoryId` (FK → `expense_categories.id` `ON DELETE CASCADE`), `limitSen` (integer), `createdAt`, `updatedAt` | Unique index on `(month, categoryId)` |
| `monthly_reviews` | `id`, `month` (`YYYY-MM`, unique for `2027-01`..`2027-12`), `achievements`, `goalsSummary`, `memorableMoments`, `challenges`, `improvements`, `nextMonthFocus`, `rating` (`1..10`), `createdAt`, `updatedAt` | Unique index on `month` |

> [!NOTE]
> **Currency Precision:** All MYR amounts are stored as **integer `sen`** (e.g., `RM 12.50` = `1250`), eliminating floating-point drift in sums, percentages, and budget comparisons.

---

## 4. Security, Authentication & Backup Design

### Single-User Auth on Cloudflare Workers
- **Primary Mode (Passphrase + Signed Cookie):**
  - First-time bootstrap or env-configured passphrase (`APP_PASSPHRASE` / initial setup endpoint if `users` is empty) hashes the passphrase using Web Crypto **`PBKDF2` (SHA-256, 100,000 iterations, 16-byte random salt)** — staying within Cloudflare Workers' `SubtleCrypto` 100k iteration limit and 10 ms CPU budget.
  - On login, the Worker issues a signed session token (`base64url(payload).base64url(HMAC-SHA256)`) using `SESSION_SECRET` (Workers secret) stored in an `HttpOnly; Secure; SameSite=Strict; Path=/` cookie (with `Secure` conditional only for `http://localhost` local dev).
  - Supports `Authorization: Bearer <token>` as a secondary option for CLI/API tooling if needed.
- **Optional Cloudflare Access Mode:**
  - If `CF_ACCESS_ENABLED=true`, auth middleware also accepts verified `Cf-Access-Authenticated-User-Email` (matched against `CF_ACCESS_ALLOWED_EMAIL`) so the user can layer Cloudflare Zero Trust Access (free up to 50 seats) in front of the Worker.
- **Defense-in-Depth:**
  - Every `/api/*` route (except `/api/health` and `/api/auth/*`) requires authentication via Hono middleware.
  - Strict Zod validation via `@hono/zod-validator` on all request bodies, query params, and restore payloads.
  - Exclusive Drizzle parameterized queries (zero string-interpolated SQL).
  - Security headers middleware: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and strict `Content-Security-Policy`.
  - Markdown rendering sanitized through `DOMPurify` to prevent XSS in journal/notes previews.
  - CSV exports sanitize leading `=`, `+`, `-`, `@` characters to prevent spreadsheet formula injection.

### Backup & Restore
- **Full JSON Export (`GET /api/backup/export.json`):** Single versioned schema (`{ version: 1, exportedAt, timezone, data: { ...allTables } }`) excluding password hash/salt secrets.
- **CSV Exports:** Dedicated `GET /api/backup/expenses.csv` and `GET /api/backup/tasks.csv` with proper RFC-4180 quoting and RM-formatted amounts.
- **JSON Restore (`POST /api/backup/preview` & `POST /api/backup/restore`):** Validates the uploaded JSON against a strict Zod backup schema, shows per-table record counts in a confirmation dialog before committing, and executes a clean chunked D1 restore respecting D1's statement limits.
- **Off-Platform Backups:** `README.md` documents `wrangler d1 export` plus a scheduled GitHub Actions workflow template for encrypted/private automated backups.

---

## 5. Key Edge Cases & Architectural Mitigations

| Edge Case | Risk | Mitigation |
|---|---|---|
| **D1 100-parameter & 50-query free-tier caps** | Large JSON restore or holiday seeding exceeds 100 SQL bound params/query or 50 queries/request | Chunk multi-row inserts dynamically based on `Math.floor(90 / columnCount)` rows per statement and execute via `env.DB.batch()`. Keep dashboard endpoint to ≤8 compact parallel/batched queries. |
| **Workers `SubtleCrypto` PBKDF2 limit & 10 ms CPU cap** | PBKDF2 >100,000 iterations throws `NotSupportedError` in `workerd` | Pin PBKDF2-SHA256 at `100_000` iterations (verified Workers max) with constant-time comparison and fast HMAC-SHA256 verification on subsequent API requests (<0.5 ms CPU). |
| **Timezone rollover (`Asia/Kuala_Lumpur`, UTC+8)** | Between 00:00 and 07:59 MYT, `new Date().toISOString().slice(0, 10)` returns *yesterday* (UTC date) | Centralize `todayMYT()` and date formatting in `@myplanner/shared` using `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kuala_Lumpur' })` and never slice UTC `toISOString()` for local calendar dates. |
| **Recurring Calendar Events** | Materializing infinite DB rows bloats D1; mutating recurrences gets messy | Store 1 canonical rule row in `events` (`none`/`daily`/`weekly`/`monthly`/`yearly` + optional `recurrenceUntil`) and expand occurrences purely in memory over the requested view window (`[from, to]`), handling month-end clamping (e.g., Jan 31 → Feb 28 in 2027). |
| **2027 Malaysian Holidays & Lunar / Replacement Dates** | Islamic holidays (Aidilfitri, Aidiladha, Awal Muharram, Maulidur Rasul) are subject to official moonsighting, and Sunday holidays trigger Monday replacements in KL/Selangor | Pre-seed all 2027 National + KL + Selangor holidays (including Sunday replacements such as CNY Mon 8 Feb, Agong Birthday / Awal Muharram Mon 7 Jun, Maulidur Rasul replacement Mon 16 Aug, KL Federal Territory Day 1 Feb, Sultan of Selangor's Birthday 11 Dec) with `region` tags and full UI CRUD + toggle (`isObserved`) so dates can be adjusted immediately if official gazettes shift. |
| **Habit Streak Calculation (`daily` vs `X/week`)** | Checking "today" before the user logs shouldn't falsely reset an active streak to 0 | Compute current streak anchored at today if completed, else yesterday (for daily habits); for weekly habits (`X times/week`), evaluate completed ISO weeks (Mon–Sun) plus current in-progress week grace period. Unit-test extensively in `@myplanner/shared`. |
| **Deleting an Expense Category in Use** | Deleting a category linked to existing expenses could orphan records or fail unexpectedly | Use `ON DELETE RESTRICT` at DB level and expose a clear API error + UI option to archive categories instead of deleting ones with linked transactions. |
| **Vitest + D1 Testing on Windows + Node 24** | Native SQLite compilation or Workers pool friction on Windows | Use a clean D1-compatible test harness (Miniflare / `@cloudflare/vitest-pool-workers` or `wrangler` local D1 via Miniflare, verified in Phase 1/2) running the real generated Drizzle SQL migrations against an in-memory SQLite D1 instance per test suite. |
| **Print Layouts (`@media print`)** | Sidebar, nav bars, buttons, and dark backgrounds waste ink and break page flow | Dedicated `@media print` CSS rules hide chrome/nav, force crisp light-paper ink contrast, and cleanly paginate Daily Planner and Weekly Calendar views. |

---

## 6. Design Direction & UX Architecture

- **Visual System:** Warm, calm minimalist aesthetic inspired by Apple & Notion — off-white paper canvas (`#FAF9F7`) in light mode, deep slate-charcoal (`#111214`) in dark mode, subtle `1px` borders, soft elevation, generous whitespace, and clear typographic hierarchy (`Inter` / system sans + `JetBrains Mono` for tabular MYR figures and timestamps).
- **Navigation:**
  - **Desktop (`lg+`):** Collapsible left sidebar with `Today` (`/`) as the primary execution landing page, plus Daily Planner (`/today`), Calendar, Goals, Habits, Journal, Finance (MYR), Reviews, Settings, and theme toggle.
  - **Mobile / Tablet:** Clean sticky top header + compact bottom tab bar (`Today`, `Calendar`, `Habits`, `Journal`, and `More` drawer for Daily Planner, Goals, Finance, Reviews, Settings).
- **Module A — "Today" Command Center (`/`):**
  - **Header & Context:** Current date & day of week (`Asia/Kuala_Lumpur`), personalized greeting, and daily affirmation/quote.
  - **Weekly Strip Navigation:** Interactive 7-day horizontal strip (`Mon 12`–`Sun 18`) with prev/next week arrows and **"Jump to Today"** button. Selecting any day updates Priorities, Schedule, Tasks, Habits, Reflection, Upcoming Events, Goals, and Monthly Financial Snapshot.
  - **Customizable Modules (persisted in `settings.dashboardLayoutJson`):**
    1. `priorities` — **Today's Priorities, Tasks & Time-Block Schedule** (Top 3 Daily Priorities, daily task checklist, yesterday's unfinished task carryover banner with one-click carry over, and integrated Time-Block Schedule with inline add/edit/complete).
    2. `habits` — **Interactive Weekly Habit Grid** (habits as rows, `Mon–Sun` of selected week as columns, direct one-click check/uncheck, and current streak counters).
    3. `focus` — **Focus Session (Pomodoro Tool)** (configurable `25/5` and `50/10` intervals, start/pause/reset/skip, daily session counter, and optional link to one of Today's Priorities/Tasks).
    4. `reflection` — **Daily Reflection Preview & Journal Link** (selected-date mood, gratitude, snippet or inline quick-capture prompt, plus direct link to `/journal?date=YYYY-MM-DD`).
    5. `events` — **Upcoming Events & Malaysian Holidays** (next 14 days of calendar events and observed Malaysian holidays).
    6. `goals` — **Active Goal Progress** (compact progress bars for active Q1–Q4 / Annual 2027 goals).
    7. `finance` — **Current Month Financial Snapshot (MYR)** (Month-to-Date Spending vs. Monthly Budget progress bar, Net Savings, and Income in `RM`).
- **Interaction Polish:** Skeleton loaders, thoughtful empty states with one-click CTAs, destructive action confirmation modals, toast feedback, keyboard-friendly forms, optimistic updates on task/habit checkboxes, and search/filter controls across Tasks, Journal, Goals, and Finance.

---

## 7. Phased Implementation Roadmap

Each phase ends with full `pnpm -r typecheck`, `pnpm -r test`, dev-server smoke verification, and a concise summary before proceeding.

1. **Phase 1 — Foundation & Layout:**
   - Initialize `pnpm` workspace monorepo, strict TypeScript base config, `.gitignore`, `.env.example`.
   - Scaffold `packages/shared` (MYT date helpers, MYR money helpers, core schemas, unit tests).
   - Scaffold `apps/web` (Vue 3, Vite, Tailwind CSS v4, `shadcn-vue`, `lucide-vue-next`, Pinia, Vue Router, light/dark theme toggle, responsive sidebar + mobile nav, `@media print` base styles).
   - Scaffold `apps/api` (Cloudflare Worker + Hono + `wrangler.toml` with D1 + Static Assets config + `/api/health` route + Vite dev proxy).
2. **Phase 2 — Database, Auth & Core API:**
   - Implement full Drizzle schema (`apps/api/src/db/schema.ts`) and generate initial SQL migration.
   - Implement idempotent 2027 Malaysian holiday & default settings/categories seed logic.
   - Build Web Crypto PBKDF2/HMAC single-user auth + optional Cloudflare Access middleware + security headers + Login/Setup UI flow.
   - Implement Settings API & Settings UI basics; establish Vitest API + repository test suite running real migrations.
3. **Phase 3A — Core Daily & Task Slice:**
   - Implement `tasks`, `daily_plans`, and `daily_time_blocks` repositories, Hono RPC routes, and Vitest tests.
   - Build Daily Planner (`/today` and `/day/:date`) with time-blocked schedule, Top 3 Daily Priorities, full task CRUD/filtering, Daily Highlights, Tomorrow's Priorities carryover (with one-click move to tomorrow), optimistic Pinia stores, and print styling.
4. **Phase 3B — Calendar & Today Command Center Slice:**
   - Implement `events`, `holidays`, and `dashboard` (Today Command Center) aggregation APIs + recurrence expansion + Vitest tests (returning active-date tasks, yesterday carryover counts, time blocks, interactive weekly habit grid + streaks, journal reflection preview, upcoming events/holidays, active goals, and MYR financial snapshot).
   - Build Calendar (`/calendar`) with FullCalendar (Monthly/Weekly/Daily) + custom 2027 12-month Year Overview grid, event CRUD with colour categories & recurrence, and Malaysian 2027 holiday management panel.
   - Build actionable **"Today" Command Center (`/`)** with `Asia/Kuala_Lumpur` greeting, daily affirmation, interactive 7-day Weekly Strip Navigation (`Jump to Today`), Priorities/Tasks + Time-Block Schedule + Carryover banner, Interactive Weekly Habit Grid, Focus Session Pomodoro timer, Daily Reflection preview with `/journal?date=` link, Upcoming Events/Holidays, Active Goal Progress, MYR Financial Snapshot (MTD Spending vs. Budget + Net Savings), and widget visibility/order customization persisted in `settings`.
5. **Phase 4A — Goals & Habit Tracker:**
   - Implement `goals`, `goal_milestones`, `habits`, and `habit_logs` APIs, streak engine, and Vitest tests.
   - Build Goals (`/goals`) supporting Annual (2027) / Quarterly (Q1–Q4) / Monthly horizons, categories, milestone checklists, and auto/manual progress calculation.
   - Build Habit Tracker (`/habits`) with pre-seedable habits, daily checklist, weekly grid, monthly heatmap calendar, current/best streaks, completion rates, and Chart.js consistency trend charts.
6. **Phase 4B — Journal & Monthly/Yearly Reviews:**
   - Implement `journal_entries` and `monthly_reviews` + 2027 Year-in-Review aggregation APIs and Vitest tests.
   - Build Journal (`/journal`) with `YYYY-MM-DD` entries, Markdown editor with live/toggle sanitized preview, mood (1–5), gratitude list, reflections, and keyword/mood/date-range search & filters.
   - Build Reviews (`/reviews`) with Jan–Dec 2027 structured monthly review templates (auto-pulling monthly goal/habit/finance snapshots) and consolidated 2027 Year-in-Review dashboard.
7. **Phase 5 — Finance Tracker (`MYR`):**
   - Implement `expense_categories`, `incomes`, `expenses`, `monthly_budgets`, and monthly/yearly finance summary APIs (all integer `sen`) + Vitest tests.
   - Build Finance (`/finance`) with MYR (`RM`) formatting, income & expense CRUD, custom categories, monthly budget progress bars with overspend alerts, net savings summary cards, and Chart.js visualizations (category breakdown + 2027 monthly income vs. expense trend).
8. **Phase 6 — Backup, Security Hardening, Tests & Deployment Prep:**
   - Implement full JSON export, Expenses & Tasks CSV exports, and validated JSON restore with preview confirmation.
   - Run full security audit (headers, auth boundaries, CSP, XSS/CSV sanitization, secret hygiene), responsive & print QA, `pnpm -r typecheck`, `pnpm -r test`, and full production build verification (`apps/web` → `apps/api` static assets).
   - Write comprehensive `README.md` covering local setup, D1 creation/migrations, secrets, deployment (`wrangler deploy`), and automated off-platform D1 backups (`wrangler d1 export` + GitHub Actions).

---

## Ready to Proceed?
Please confirm if you'd like any adjustments to the folder structure, database schema (e.g., separate `incomes` and `daily_plans`/`daily_time_blocks` tables), or authentication model before I begin **Phase 1 — Foundation & Layout**.
