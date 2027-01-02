# SWORD Store

Multilingual storefront and administration API for SWORD, built with React, Vite, Express, Drizzle ORM, and PostgreSQL (Neon in hosted environments).

## Requirements

- Node.js 22 or newer
- Bun 1.5 or newer (the repository lockfile is `bun.lock`)
- A PostgreSQL database for local API, booking, and administration work

## Local setup

```sh
bun install --frozen-lockfile
cp .env.example .env
bun run dev
```

Set either `DATABASE_URL` or the `SQL_*` connection variables in `.env`. `DATABASE_URL` takes precedence. Never commit `.env` or live credentials.

## Commands

```sh
bun run lint       # TypeScript check
bun run test       # Unit and request-error regression tests
bun run build      # Vite production build
bun run start      # Start the Express server in production mode
```

GitHub Actions runs type-check, tests, and build for pushes to `main` and pull requests targeting `main`.

## Database changes

Update `src/db/schema.ts`, generate a Drizzle migration, review the generated SQL, then apply it only to the intended database:

```sh
bun run db:generate
bun run db:migrate
```

These commands apply to the `DATABASE_URL` or `SQL_*` connection in the active environment. Confirm the target before running a migration; do not point a local command at Production unintentionally.

## Product media

Local development stores uploads under `uploads/`. Vercel uploads use the public Blob store connected to the `web-sword` project; Vercel supplies `BLOB_READ_WRITE_TOKEN` to Development, Preview, and Production. Do not add token values to `.env.example` or source control.

## Main paths

- `src/components/` — storefront and admin UI
- `src/server/` — Express routes, authentication, upload handling, and API middleware
- `src/db/` — Drizzle schema and database setup
- `src/shared/` — validation, pricing, scheduling, and localization rules
- `drizzle/` — generated database migrations
- `api/` and `server.ts` — Vercel and local server entry points
