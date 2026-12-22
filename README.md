# My Tasks

A simple, responsive personal todo list built with Next.js (App Router), TypeScript,
Tailwind CSS, Drizzle ORM and Neon PostgreSQL. Task data is stored in Neon, so the
same list is available from your laptop and your phone.

## Stack

- Next.js (App Router, Server Actions) + TypeScript
- Tailwind CSS
- Neon PostgreSQL + Drizzle ORM (`@neondatabase/serverless`, HTTP driver)
- Lightweight JWT session auth (`jose`) with bcrypt password checks (`bcryptjs`)
- Lucide React icons

There is no separate backend: all rendering and database access happen in Next.js
server code. The browser never talks to PostgreSQL.

## Getting started

Requirements: Node.js 20+ and a Neon PostgreSQL database with the existing
`users` and `tasks` tables.

```bash
npm install
cp .env.example .env
```

Fill in `.env`:

```
DATABASE_URL=postgresql://...your Neon connection string...
AUTH_SECRET=a long random string
```

Then:

```bash
npm run dev     # http://localhost:3000
npm run build   # production build
npm run lint    # eslint
```

Sign in with an existing user from the `users` table (username + password).
There is no registration flow.

## Environment variables

| Name           | Required | Description                                        |
| -------------- | -------- | -------------------------------------------------- |
| `DATABASE_URL` | yes      | Neon PostgreSQL connection string (server-only)    |
| `AUTH_SECRET`  | yes      | Secret used to sign session cookies (server-only)   |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | for push | VAPID keys from `npx web-push generate-vapid-keys` |
| `VAPID_SUBJECT` | for push | `mailto:` contact used by VAPID                    |
| `CRON_SECRET`  | for cron | Secret checked by `/api/cron/daily-push`            |

Web Push needs a one-time database migration. Run `scripts/001_push_subscriptions.sql`
in the Neon SQL editor before enabling the reminder button.

Public read-only share links need `scripts/002_share_links.sql` in the Neon SQL
editor too. The "Chia sẻ" button on the dashboard creates and copies a
`/share/<token>` URL; anonymous visitors can view that user's tasks and stats
without signing in. Use the rotate icon next to it to revoke the old link.

Cron runs at 02:00 UTC = 09:00 Vietnam time via `vercel.json` and posts to
`/api/cron/daily-push` with `Authorization: Bearer $CRON_SECRET`. Vercel injects
that header automatically; for a manual test:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://<your-domain>/api/cron/daily-push
```

Never commit `.env` (it is gitignored). Only `.env.example` is committed.

## Project structure

```
app/
  actions/          Server Actions (auth, tasks, groups)
  dashboard/        Main task dashboard, calendar and charts (auth protected)
  login/            Login page
  layout.tsx        Root layout (metadata, PWA, fonts)
  page.tsx          Redirects to /dashboard or /login
  manifest.ts       PWA manifest
components/
  auth/             Login form
  dashboard/        Header
  groups/           Task group manager
  tasks/            Task board, card, form, filter selects, stats
  ui/               Shared UI (modal)
lib/
  auth/             Session handling and credential verification
  db/               Drizzle client, schema and queries
  utils/            Formatting and status helpers
proxy.ts            Route protection (session cookie check)
public/icons/       PWA icons
```

## Database

The app uses three existing tables: `users`, `task_groups` and `tasks`. Tasks can
belong to at most one group via `tasks.group_id`; deleting a group sets that
column to NULL without deleting its tasks. Schema definitions in
`lib/db/schema.ts` mirror the existing database so Drizzle can query it. No
migrations are run and no tables are created or altered by the app.

`completed_at` is managed by the server: it is set when a task becomes `COMPLETED`
and cleared when it moves to any other status.

## Security notes

- `DATABASE_URL`, `AUTH_SECRET` and `password_hash` stay on the server.
- Every task mutation re-verifies the session and scopes queries by `user_id`.
- Sessions are signed HTTP-only cookies (`SameSite=Lax`, `Secure` in production).

## Deploying to Vercel

Push the repository, import it in Vercel, and set `DATABASE_URL` and `AUTH_SECRET`
in the project environment variables.
