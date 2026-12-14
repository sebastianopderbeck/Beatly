# Beatly

A marketplace for music beats: beatmakers publish their beats, and singers discover them, play previews, and reserve them under different license types.

![Beatly catalog with sample data](docs/screenshot.png)

## Overview

Beatly connects producers (beatmakers) with singers. Each beatmaker gets a public store page and a dashboard to upload beats, price them under up to three license types, and follow up on incoming reservations. Visitors browse a global catalog, filter it by category, play short previews, and reserve a beat by leaving an email address or a WhatsApp number, with no account needed.

In this version a reservation is a contact request. Payment and delivery of the full track happen outside the app, between the buyer and the beatmaker, over email or WhatsApp.

The project is a JavaScript monorepo (npm workspaces) with a React frontend, an Express API, and a shared package of Zod schemas and constants. The UI copy, the API error messages, and the design docs in [`specs/`](specs/) are in Spanish.

## Features

- **Catalog**: published beats with cover, title, category, BPM, beatmaker, and lowest price. The UI filters by one or more categories; the API also filters by beatmaker, price range, and BPM range, sorts by newest or price, and paginates.
- **Beat detail and store pages**: each beat has a detail page with its licenses, and each beatmaker has a public store (`/store/:slug`) with bio, avatar, social links, and published beats.
- **Preview player**: a single player shared across the app; starting a preview stops the current one, and playback stops after 15 seconds.
- **Reservations without an account**: the buyer picks a license and a contact channel (email or WhatsApp). For WhatsApp, the API returns a `wa.me` link with a prefilled message to the beatmaker.
- **Beatmaker dashboard**: list beats, play their previews, publish, unpublish, and delete them; list reservations and mark them as contacted, confirmed, or cancelled.
- **Upload wizard** in three steps (files, metadata, licenses): an MP3 or WAV master up to 50 MB, a JPG, PNG, or WebP cover up to 5 MB, title, category, and BPM prefilled from the file name, a range slider to pick a 5 to 15 second preview window, and a choice between saving as a draft or publishing right away.
- **File name convention**: `{category}-{name}-{bpm}.{ext}`, for example `trap-darksoul-140.mp3`. Parts that do not match are left empty for the beatmaker to fill in.
- **Licenses per beat**: `basic`, `premium`, and `exclusive`, at most one of each type per beat, priced in ARS or USD. A beat needs at least one active license to be published.
- **Exclusive sales**: when the beatmaker confirms a reservation for an exclusive license, the beat becomes `sold_exclusive`, all its licenses are deactivated, and it leaves the catalog.
- **Categories**: eight default categories are seeded (`trap`, `drill`, `rkt`, `reggaeton`, `boombap`, `rnb`, `pop`, `otros`); platform admins can add, rename, and deactivate categories through the API.
- **Light and dark mode**: follows the system preference and can be toggled from the app bar.
- **Installable PWA** (vite-plugin-pwa) with runtime caching for covers and public API responses.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 5, React Router 6 |
| UI | Material UI 5 and MUI Icons, light and dark themes |
| PWA | vite-plugin-pwa (Workbox) |
| Backend | Node.js 20, Express 4 |
| Database | PostgreSQL 16 |
| Query builder and migrations | Knex 3 |
| Validation | Zod 3 (schemas in `@beatly/shared`, applied by the API) |
| Auth | JWT access token (jsonwebtoken) and rotating refresh token in an HttpOnly cookie; passwords hashed with bcryptjs |
| File uploads | multer (in memory), then saved to the local disk |
| Tooling | ESLint 8, Prettier 3, Vitest 1, concurrently |

The ADRs in [`specs/adr/`](specs/adr/) also plan Cloudflare R2 storage, BullMQ jobs on Redis, ffmpeg preview generation, sharp image processing, Resend email, and Playwright end-to-end tests. None of these is implemented yet; the Redis container and the related environment variables are there for that work. Until R2 lands, the API keeps files on the local disk, see [File storage](#file-storage).

## Project structure

```text
Beatly/
├── app/                   React + Vite frontend (@beatly/app)
│   ├── index.html
│   ├── vite.config.js     Dev server, /api proxy, PWA manifest and caching
│   └── src/
│       ├── pages/         Route components (catalog, beat detail, store, login, register, dashboard, upload)
│       ├── components/    Shared components, one folder each (ComponentName/index.jsx)
│       ├── contexts/      AuthContext, ColorModeContext, PreviewPlayerContext
│       ├── services/      api.js: fetch client with automatic token refresh
│       └── utils/         MUI theme (light and dark)
├── server/                Express API (@beatly/server)
│   ├── src/
│   │   ├── modules/       auth, beatmakers, beats, categories, licenses, reservations
│   │   ├── middleware/    JWT auth and roles, Zod validation, error handler
│   │   ├── storage/       File storage on the local disk and the /public/files route
│   │   ├── db/            Knex config, connection, migrations, seeds
│   │   ├── config/        env.js: environment variables and defaults
│   │   ├── app.js         Express app and route mounting
│   │   └── server.js      Entry point
│   └── storage/           Uploaded files, created at runtime and ignored by git
├── shared/                Zod schemas and constants used by the API and the app (@beatly/shared)
│   └── src/
│       ├── schemas/       auth, beat, beatmaker, category, license, reservation
│       ├── constants/     Roles, statuses, license types, currencies, default categories, limits
│       └── index.js
├── specs/                 Spec-driven design docs: vision, glossary, ADRs, API and data model contracts, features
├── docker-compose.yml     PostgreSQL 16 and Redis 7 for local development
├── .env.example           Environment variable template
├── CLAUDE.md              Guidance for AI coding assistants
└── package.json           Workspace root and scripts
```

`@beatly/shared` is consumed as source (no build step) through the entry points `@beatly/shared`, `@beatly/shared/schemas`, and `@beatly/shared/constants`. All packages are ES modules (`"type": "module"`).

Each backend module lives in `server/src/modules/<feature>/` and follows the layering below, with dependencies flowing left to right only:

```text
<feature>.routes.js → <feature>.handlers.js → <feature>.service.js → <feature>.repository.js
```

Routes declare the Express routers and attach the auth and validation middleware, handlers turn requests into responses, services hold business rules, and repositories hold the Knex queries. Only `auth` and `reservations` have a service file today; the other modules call their repository straight from the handlers.

## Requirements

- [Node.js](https://nodejs.org/) 20 LTS or later, with npm 7 or later (for workspaces)
- [Docker](https://www.docker.com/) with the Compose plugin (`docker compose`)

## Getting started

### 1. Clone and install

```bash
git clone <repo-url>
cd Beatly
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

The API loads `.env` from the repository root (see `server/src/config/env.js`), and so do the Knex migration and seed commands. The frontend reads no environment variables. The values in `.env.example` work with the Docker setup below; change `JWT_SECRET` before using the app anywhere but your machine.

| Variable | Required | Default in code | Description |
|---|---|---|---|
| `DATABASE_URL` | Yes | `postgres://localhost:5432/beatly` | PostgreSQL connection string. The code default has no credentials; for the Docker database use the value from `.env.example`, `postgres://beatly:beatly_dev_2024@localhost:5432/beatly`. |
| `JWT_SECRET` | Yes, outside local development | `dev-secret-change-me` | Secret used to sign access tokens. |
| `JWT_EXPIRES_IN` | No | `15m` | Access token lifetime, in `jsonwebtoken` format. |
| `REFRESH_TOKEN_EXPIRES_DAYS` | No | `30` | Refresh token lifetime in days, enforced in the database. The cookie itself always lasts 30 days. |
| `NODE_ENV` | No | `development` | When set to `production`, the refresh token cookie gets the `Secure` flag. |
| `API_PORT` | No | `3001` | API port. The Vite proxy always targets `http://localhost:3001`, so update `app/vite.config.js` if you change it. |
| `CORS_ORIGIN` | No | `http://localhost:5173` | Origin allowed by CORS, with credentials. |
| `STORAGE_DIR` | No | `server/storage` | Folder for uploaded files, absolute or relative to the repository root. See [File storage](#file-storage). |
| `R2_ACCOUNT_ID` | No | None | Cloudflare R2 account ID, for the planned R2 storage. Not used by the committed code. |
| `R2_ACCESS_KEY_ID` | No | None | Cloudflare R2 access key. Not used by the committed code. |
| `R2_SECRET_ACCESS_KEY` | No | None | Cloudflare R2 secret key. Not used by the committed code. |
| `R2_BUCKET` | No | `beatly` | R2 bucket name. Not used by the committed code. |
| `R2_PUBLIC_URL` | No | Empty | Public CDN base URL for files. Not used by the committed code; the PWA caches covers from `https://cdn.beatly.com/covers/`, hard-coded in `app/vite.config.js`. |
| `REDIS_URL` | No | `redis://localhost:6379` | Redis connection string, for the planned BullMQ jobs. Not used yet. |
| `RESEND_API_KEY` | No | None | Resend API key, for the planned email notifications. Not used yet. |
| `EMAIL_FROM` | No | `noreply@beatly.com` | Sender address for the planned emails. Not used yet. |

### 3. Start PostgreSQL and Redis

```bash
npm run db:up
```

This starts two containers:

- `beatly-postgres`: PostgreSQL 16 on port `5432`, user `beatly`, database `beatly`. Data persists in the `pgdata` volume.
- `beatly-redis`: Redis 7 on port `6379`.

`npm run db:down` stops and removes the containers but keeps the volume. To delete the database data as well, run `docker compose down -v`.

### 4. Run migrations and seeds

```bash
npm run db:migrate
npm run db:seed
```

Or run steps 3 and 4 in one go:

```bash
npm run setup
```

`setup` waits only 3 seconds for PostgreSQL to start. If the migrations fail because the database is not ready yet, run `npm run db:migrate` and `npm run db:seed` again.

The migrations in `server/src/db/migrations/` create the tables `categories`, `beatmakers`, `beats`, `licenses`, `license_presets`, `buyers`, `reservations`, `platform_admins`, and `refresh_tokens`. The only seed inserts the default categories and skips slugs that already exist, so it is safe to run again. No users are seeded.

### 5. Start the development servers

```bash
npm run dev
```

This runs both workspaces at once:

- API at `http://localhost:3001`, restarted on file changes by `node --watch`.
- App at `http://localhost:5173`, with Vite proxying `/api` to the API.

To check that the API is up:

```bash
curl http://localhost:3001/api/v1/health
```

It answers `{"status":"ok"}`.

### 6. Create accounts

- **Beatmaker**: sign up at `/register` in the app, or call `POST /api/v1/auth/register/beatmaker`.
- **Buyer**: only through the API, with `POST /api/v1/auth/register/buyer`. Buyers log in from the app by choosing "Cantante" (singer) on the login page.
- **Platform admin**: there is no sign-up endpoint and no admin UI. Insert a row by hand, with a bcrypt hash of the password (the API uses bcryptjs with 12 rounds), then log in through the API with `"role": "platform_admin"`:

```bash
docker exec -it beatly-postgres psql -U beatly -d beatly \
  -c "INSERT INTO platform_admins (email, password_hash) VALUES ('<admin-email>', '<bcrypt-hash>');"
```

### Create a migration

```bash
npm run migrate:make -w server -- <migration_name>
```

The existing migrations use ES module exports (`export const up` and `export const down`); keep new ones the same, since the server package is `"type": "module"`.

## Scripts

Run these from the repository root.

| Script | Description |
|---|---|
| `npm run dev` | Start the API and the app together with `concurrently`. |
| `npm run dev:server` | Start only the API, with `node --watch`. |
| `npm run dev:app` | Start only the Vite dev server. |
| `npm run setup` | Start the containers, wait 3 seconds, run migrations, then seeds. |
| `npm run db:up` | Start the PostgreSQL and Redis containers (`docker compose up -d`). |
| `npm run db:down` | Stop and remove the containers (`docker compose down`). |
| `npm run db:migrate` | Run pending Knex migrations. |
| `npm run db:seed` | Run the Knex seeds. |
| `npm run build` | Run `build:shared`, then `build:server` and `build:app` in parallel. Fails today, see [Known limitations](#known-limitations). |
| `npm run build:shared` | Run the `build` script of `shared`, which does not define one. |
| `npm run build:server` | Run the `build` script of `server`, which does not define one. |
| `npm run build:app` | Build the frontend for production into `app/dist`. |
| `npm test` | Run Vitest once (`vitest run`). |
| `npm run lint` | Lint `shared`, `server`, and `app` sources (`.js`, `.jsx`) with ESLint. |
| `npm run format` | Format `shared`, `server`, and `app` sources with Prettier. |

Workspace scripts run with `npm run <script> -w <workspace>`:

| Workspace | Script | Description |
|---|---|---|
| `server` | `dev` | `node --watch src/server.js` |
| `server` | `start` | `node src/server.js` |
| `server` | `migrate` | `knex migrate:latest` |
| `server` | `migrate:make` | Create a new migration file. |
| `server` | `seed` | `knex seed:run` |
| `app` | `dev` | Vite dev server on port 5173. |
| `app` | `build` | `vite build` |
| `app` | `preview` | Serve the production build locally (`vite preview`). |

`shared` has no scripts.

Code style is enforced with Prettier (no semicolons, single quotes, trailing commas, 100-character lines) and ESLint with the React and React Hooks rules.

## Testing

`npm test` runs Vitest from the root without a config file, so it uses Vitest's default pattern and picks up files such as `*.test.js`, `*.spec.js`, or `*.test.jsx` anywhere outside `node_modules`. The only tests so far cover the storage module, next to its sources in `server/src/storage/`.

To run a single test file:

```bash
npx vitest run <path/to/file.test.js>
```

## API overview

All endpoints live under `/api/v1`. Request bodies and catalog query parameters are validated with the Zod schemas from `@beatly/shared`. Protected endpoints expect `Authorization: Bearer <access-token>`. Errors share one shape:

```json
{ "error": { "code": "validation_error", "message": "...", "field": "email" } }
```

| Prefix | Auth | Purpose |
|---|---|---|
| `/api/v1/public/*` | None | Catalog, beat details, stores, categories, reservations, files |
| `/api/v1/auth/*` | None, except `logout` and `me` | Registration, login, token refresh, logout |
| `/api/v1/me/*` | JWT with the `beatmaker` role | Profile, beats, uploads, licenses, license presets, reservations |
| `/api/v1/admin/*` | JWT with the `platform_admin` role | Category management |

Health check: `GET /api/v1/health`.

### Public

| Method | Path | Description |
|---|---|---|
| `GET` | `/public/categories` | Active categories (`id`, `slug`, `label`). |
| `GET` | `/public/catalog` | Published beats with their active licenses. Query: `category` (comma-separated slugs), `beatmaker` (slug), `min_price`, `max_price`, `bpm_min`, `bpm_max`, `sort` (`newest`, `price_asc`, `price_desc`), `page`, `page_size` (default 20, max 50). |
| `GET` | `/public/beats/:beatmakerSlug/:beatSlug` | A published beat with its active licenses. |
| `GET` | `/public/stores/:slug` | A beatmaker's public profile and published beats. |
| `POST` | `/public/reservations` | Reserve a beat: `beat_id`, `license_id`, `buyer_name`, `buyer_contact_channel` (`email` or `whatsapp`), `buyer_contact_value`, optional `buyer_message`. Returns `contact_redirect_url` for WhatsApp. |
| `GET` | `/public/files/*` | Previews and covers from the local storage, with range requests. Masters and uploaded audio answer 404. |

### Auth

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/auth/register/beatmaker` | None | `email`, `password` (at least 8 characters), `display_name`, `contact_email`, optional `whatsapp_number` (E.164). |
| `POST` | `/auth/register/buyer` | None | `email`, `password`, optional `display_name`. |
| `POST` | `/auth/login` | None | `email`, `password`, `role` (`beatmaker`, `buyer`, or `platform_admin`). |
| `POST` | `/auth/refresh` | Refresh cookie | Returns a new access token and rotates the refresh token. |
| `POST` | `/auth/logout` | Bearer | Revokes the refresh token and clears the cookie. |
| `GET` | `/auth/me` | Bearer | The token claims (`sub`, `role`, `email`). |

### Beatmaker

| Method | Path | Description |
|---|---|---|
| `GET` | `/me/profile` | Own profile. |
| `PATCH` | `/me/profile` | Update `display_name`, `bio`, `avatar_url`, `contact_email`, `social_links`. |
| `GET` | `/me/beats` | Own beats. Query: `status`, `page`, `page_size`. |
| `POST` | `/me/beats` | Create a beat as `draft` from the upload IDs, with optional licenses. |
| `POST` | `/me/beats/uploads/audio` | Multipart field `file`, MP3 or WAV up to 50 MB. Returns `upload_id` and `parsed_filename`. |
| `POST` | `/me/beats/uploads/cover` | Multipart field `file`, JPG, PNG, or WebP up to 5 MB. Returns `upload_id` and `url`. |
| `PATCH` | `/me/beats/:id` | Update title, category, BPM, and preview window. Not allowed once the beat is `sold_exclusive`. |
| `POST` | `/me/beats/:id/publish` | Publish; requires at least one active license. |
| `POST` | `/me/beats/:id/unpublish` | Unpublish. |
| `DELETE` | `/me/beats/:id` | Delete the beat and its files. Only allowed when it is not published, not sold, and has no reservations other than cancelled ones. |
| `GET` | `/me/beats/:beatId/licenses` | All licenses of a beat, active or not. |
| `POST` | `/me/beats/:beatId/licenses` | Add a license: `type`, `price_amount`, optional `price_currency` (default `ARS`) and `description`. At most one license per type. |
| `PATCH` | `/me/beats/:beatId/licenses/:licenseId` | Update price, currency, or description. |
| `DELETE` | `/me/beats/:beatId/licenses/:licenseId` | Deactivate a license. |
| `GET` | `/me/license-presets` | Own license presets. |
| `POST` | `/me/license-presets` | Create a preset: `name`, `items` (1 to 3 licenses), `is_default`. |
| `DELETE` | `/me/license-presets/:presetId` | Delete a preset. |
| `GET` | `/me/reservations` | Received reservations. Query: `status`, `page`, `page_size`. |
| `PATCH` | `/me/reservations/:id/status` | Set `status` to `contacted`, `confirmed`, or `cancelled`, with optional `status_notes`. |

### Admin

| Method | Path | Description |
|---|---|---|
| `GET` | `/admin/categories` | All categories, including inactive ones. |
| `POST` | `/admin/categories` | Create a category: `slug`, `label`. |
| `PATCH` | `/admin/categories/:id` | Update `label` or `is_active`. |

The full contract in [`specs/contracts/api.md`](specs/contracts/api.md) also describes endpoints that are not implemented yet, such as the buyer reservation history, admin moderation of beatmakers and beats, and updating or applying license presets. The data model is in [`specs/contracts/data-model.md`](specs/contracts/data-model.md).

## Authentication

- **Access token**: a JWT signed with `JWT_SECRET`, with the claims `sub`, `role`, and `email`. It expires after `JWT_EXPIRES_IN` (15 minutes by default). The app keeps it in memory only.
- **Refresh token**: a random value sent in the HttpOnly cookie `refresh_token` (`SameSite=Strict`, path `/api/v1/auth`, `Secure` in production, 30-day max age). The database stores only its SHA-256 hash in `refresh_tokens`, with its expiry (`REFRESH_TOKEN_EXPIRES_DAYS`) and user agent.
- **Rotation**: every refresh revokes the previous refresh token and issues a new one.
- **Auto-refresh**: when a request gets a 401 and the app holds an access token, the API client calls `/auth/refresh` once and retries the request. On page load, the app calls `/auth/refresh` to restore the session.
- **Roles**: `beatmaker`, `buyer`, and `platform_admin`, each stored in its own table (`beatmakers`, `buyers`, `platform_admins`), so login takes the role explicitly. Passwords are hashed with bcryptjs (12 rounds). Suspended beatmakers cannot log in.

## File storage

The API keeps uploaded files on its local disk, in `server/storage/` by default; set `STORAGE_DIR` to use another folder. The folder is created on the first upload and ignored by git. Each file has a key, its path inside that folder, following the layout planned in [ADR-002](specs/adr/002-storage-audio.md):

| Key | Written when | Served |
|---|---|---|
| `uploads/<upload_id>/original.<ext>` | An audio file is uploaded | No |
| `uploads/<upload_id>/cover.<ext>` | A cover is uploaded | Yes |
| `masters/<beatmaker_id>/<id>/master.mp3` | A beat is created, moved from the audio upload (also for WAV files) | No |
| `previews/<beatmaker_id>/<id>/preview.mp3` | A beat is created, copied from the master | Yes |
| `covers/<beatmaker_id>/<id>/cover.<ext>` | A beat is created, moved from the cover upload | Yes |

`<id>` is a random UUID generated when the beat is created, not the beat's ID. Served files are available at `/api/v1/public/files/<key>`, the URL the API stores in `preview_url` and `cover_url`. Any other key, and any key with `..` or empty segments, answers 404. Deleting a beat deletes its master, preview, and cover.

The code in `server/src/storage/` has three parts:

- `index.js` exports `storage`, the driver in use. Today it is always the local driver.
- `local.driver.js` implements `put(key, buffer, mimeType)`, `exists(key)`, `move(fromKey, toKey)`, `copy(fromKey, toKey)`, and `delete(key)`. `put`, `move`, and `copy` resolve to `{ url }`, and `delete` ignores missing files. The local driver ignores `mimeType`; files are served with the content type of their extension.
- `files.routes.js` exports `filesRouter`, mounted at `/api/v1/public/files`.

The planned R2 storage would be another driver with the same five methods, returning CDN URLs, selected in `index.js`.

## Design docs

The [`specs/`](specs/) folder holds the spec-driven development (SDD) documentation, in Spanish. Check it before implementing a feature; parts of it describe planned work.

- [`specs/00-vision.md`](specs/00-vision.md): product vision, users, MVP scope, and decisions.
- [`specs/01-glossary.md`](specs/01-glossary.md): domain vocabulary.
- [`specs/adr/`](specs/adr/): architecture decision records for the stack, audio storage, and auth.
- [`specs/contracts/`](specs/contracts/): API and data model contracts.
- [`specs/features/`](specs/features/): feature specs (catalog, category filters, 15-second preview, reservations, licenses, beat upload, social links, PWA).

## Known limitations

- **Local storage only**: files live on the disk of the machine that runs the API, so several API instances do not share them, and a container needs a persistent volume for `STORAGE_DIR`. Uploads that never become a beat stay under `uploads/`, and creating a beat leaves its empty upload folders behind; nothing cleans them up yet.
- **Build**: `npm run build` fails because the `shared` and `server` workspaces have no `build` script. Use `npm run build:app` for the frontend; the API runs from source with `npm run start -w server`.
- **Previews are not trimmed**: when a beat is created, the API copies the full master to the public preview path. The player plays the first 15 seconds of that file and ignores the preview window chosen in the upload wizard.
- **PWA icons**: the manifest and `index.html` reference `/icons/icon-192.png` and `/icons/icon-512.png`, but there is no `app/public/` folder with them.
- **Not wired yet**: email notifications to beatmakers on new reservations, rate limiting (`express-rate-limit` is a dependency but is not applied), and any admin UI. Reservations made by a logged-in buyer are not linked to the buyer account, because the public reservation route does not read the token.
- **Known bugs**: `PATCH /me/profile` ignores `whatsapp_number` and `slug`; updating or deactivating a license fails because the `licenses` table has no `updated_at` column; creating a license preset fails because the handler writes a `licenses_template` field instead of `items`.
- **Deployment**: the repository has no deployment configuration.
- **Development server**: Vite accepts requests for any host name (`server.allowedHosts: true`), which helps when exposing it through a tunnel.
- **Lockfiles**: both `package-lock.json` and `bun.lock` are committed; the scripts rely on npm workspaces.

## License

Released under the [MIT License](LICENSE).
