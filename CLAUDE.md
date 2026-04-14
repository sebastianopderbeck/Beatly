# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Groovealo is a marketplace for music beats. Producers (beatmakers) publish beats and singers discover, preview, and reserve them under different license types (basic/premium/exclusive). Built as a JavaScript monorepo with npm workspaces.

## Commands

```bash
# Development
npm run dev              # Run server (port 3001) + app (port 5173) concurrently
npm run dev:server       # Server only
npm run dev:app          # App only

# Database (requires Docker)
npm run setup            # Start Docker containers, run migrations & seeds
npm run db:up            # Start PostgreSQL + Redis containers
npm run db:down          # Stop containers
npm run db:migrate       # Run Knex migrations
npm run db:seed          # Run seed data

# New migration
npm run migrate:make -w server -- <migration_name>

# Build
npm run build            # Build all (shared first, then server + app in parallel)

# Quality
npm run lint             # ESLint across all workspaces
npm run format           # Prettier format all source files
npm run test             # Vitest (run all tests)
npx vitest run <file>    # Run a single test file
```

## Architecture

### Monorepo Structure

Three npm workspaces at the project root:

- **`shared/`** (`@groovealo/shared`) — Zod schemas and constants shared between frontend and backend. Importable via `@groovealo/shared/schemas` and `@groovealo/shared/constants`.
- **`server/`** (`@groovealo/server`) — Node.js + Express backend. PostgreSQL via Knex, Redis via BullMQ.
- **`app/`** (`@groovealo/app`) — React 18 + Vite 5 frontend. Material UI 5 with dark theme. PWA-enabled.

### Backend Module Pattern

Each feature lives in `server/src/modules/<feature>/` with a strict layered structure:

```
routes.js → handlers.js → service.js → repository.js
```

- **routes** — Express router definitions
- **handlers** — Receive `(req, res)`, validate input with Zod, call service
- **service** — Pure business logic, no DB access
- **repository** — Knex queries, only layer that touches the database

Dependencies flow left-to-right only, never reversed.

### API Route Layout

All endpoints under `/api/v1/`:

| Prefix | Auth | Purpose |
|---|---|---|
| `/api/v1/public/*` | None | Catalog, stores, beat details, categories |
| `/api/v1/auth/*` | None | Register, login, token refresh |
| `/api/v1/me/*` | JWT + beatmaker role | Dashboard, beat CRUD, licenses, reservations |
| `/api/v1/admin/*` | JWT + platform_admin role | Category management |

### Frontend Structure

- **Pages** in `app/src/pages/` — route-level components
- **Components** in `app/src/components/` — each in its own folder (`ComponentName/index.jsx`)
- **Contexts** — `AuthContext` (user state, login/logout) and `PreviewPlayerContext` (audio preview state)
- **Services** in `app/src/services/` — centralized API client with auto token refresh on 401
- **Routing** via React Router v6, Vite proxies `/api` to `localhost:3001` in dev

### Auth Model

JWT access token (15min, in memory) + refresh token (30 days, HttpOnly cookie with hash in DB). Token rotation on refresh.

### External Services

- **Cloudflare R2** — S3-compatible object storage for audio masters, previews, covers, avatars
- **BullMQ + Redis** — Async job queue (e.g., ffmpeg preview generation runs in background after upload)
- **Resend** — Transactional email

## Conventions

- **Paradigm**: Functional programming. Pure functions, no classes, composition over inheritance. React: functional components + hooks only.
- **Files**: `kebab-case` (e.g., `beat-card.jsx`, `beats.service.js`)
- **Components**: `PascalCase` (e.g., `BeatCard`, `FilterBar`)
- **Functions/variables**: `camelCase`
- **Constants**: `SCREAMING_SNAKE_CASE`
- **DB tables**: `snake_case` plural; columns: `snake_case`
- **Endpoints**: `kebab-case`
- **ESM**: All packages use `"type": "module"` (import/export, no require)
- **Formatting**: Prettier — no semicolons, single quotes, trailing commas, 100 char width

## Specs as Source of Truth

The `specs/` directory contains the SDD (Specification-Driven Development) documentation:
- `specs/adr/` — Architecture Decision Records (stack, storage, auth)
- `specs/features/` — Feature specifications
- `specs/contracts/` — API and data model contracts

Consult these before implementing features to align with design decisions.

## Environment

Copy `.env.example` to `.env` at the project root. Docker Compose provides PostgreSQL 16 (`localhost:5432`, user: `groovealo`, db: `groovealo`) and Redis 7 (`localhost:6379`).
