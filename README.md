# Groovealo

Marketplace de beats musicales. Los productores (beatmakers) publican sus beats y los cantantes los descubren, escuchan previews y reservan bajo distintos tipos de licencia.

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | React 18 + Vite 5 |
| UI | Material UI 5 (dark theme) |
| Backend | Node.js 20 + Express 4 |
| Base de datos | PostgreSQL 16 |
| Query builder | Knex.js 3 |
| Validación | Zod 3 (compartida front/back) |
| Auth | JWT + refresh token (HttpOnly cookie) |
| Jobs async | BullMQ + Redis 7 |
| Storage | Cloudflare R2 (S3-compatible) |
| Email | Resend |
| Testing | Vitest + Playwright |

## Requisitos previos

- [Node.js](https://nodejs.org/) v20 LTS o superior
- [Docker](https://www.docker.com/) y Docker Compose
- [ffmpeg](https://ffmpeg.org/) v6+ (para generación de previews de audio)

## Estructura del proyecto

```
groovealo/
├── shared/              ← Tipos, schemas Zod, constantes compartidas
│   └── src/
│       ├── schemas/     ← beat.schema.js, license.schema.js, etc.
│       ├── constants/   ← categories, licenseTypes, statuses
│       └── index.js
├── server/              ← Backend Node + Express
│   └── src/
│       ├── modules/     ← Un módulo por bounded context
│       │   ├── auth/
│       │   ├── beats/
│       │   ├── licenses/
│       │   ├── reservations/
│       │   ├── beatmakers/
│       │   └── categories/
│       ├── jobs/        ← Workers de BullMQ
│       ├── middleware/  ← Auth, error handler, rate limiter
│       ├── storage/     ← Adaptador S3/R2
│       ├── email/       ← Adaptador Resend
│       ├── db/          ← Knexfile, migraciones, seeds
│       ├── config/      ← Variables de entorno
│       └── app.js       ← Setup Express
├── app/                 ← Frontend React + Vite
│   └── src/
│       ├── pages/       ← Componentes de ruta
│       ├── components/  ← Componentes compartidos
│       ├── hooks/       ← Custom hooks
│       ├── contexts/    ← AuthContext, PreviewPlayerContext
│       ├── services/    ← API client (fetch wrappers)
│       └── utils/       ← Theme, helpers
├── specs/               ← Documentación SDD (ADRs, features, contracts)
├── docker-compose.yml
├── .env.example
└── package.json         ← Workspaces root
```

Cada módulo del backend sigue la estructura por capas:

```
routes.js → handlers.js → service.js → repository.js
```

## Instalación

### 1. Clonar el repositorio

```bash
git clone <repo-url>
cd groovealo
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar variables de entorno

```bash
cp .env.example .env
```

Editar `.env` con tus credenciales. Las variables requeridas:

| Variable | Descripción | Default desarrollo |
|---|---|---|
| `DATABASE_URL` | Connection string PostgreSQL | `postgres://groovealo:groovealo_dev_2024@localhost:5432/groovealo` |
| `JWT_SECRET` | Secreto para firmar tokens JWT | (cambiar obligatorio) |
| `JWT_EXPIRES_IN` | TTL del access token | `15m` |
| `REFRESH_TOKEN_EXPIRES_DAYS` | TTL del refresh token en días | `30` |
| `R2_ACCOUNT_ID` | Cloudflare R2 account ID | — |
| `R2_ACCESS_KEY_ID` | Cloudflare R2 access key | — |
| `R2_SECRET_ACCESS_KEY` | Cloudflare R2 secret key | — |
| `R2_BUCKET` | Nombre del bucket R2 | `groovealo` |
| `R2_PUBLIC_URL` | URL pública del CDN | — |
| `REDIS_URL` | Connection string Redis | `redis://localhost:6379` |
| `RESEND_API_KEY` | API key de Resend | — |
| `EMAIL_FROM` | Dirección de email remitente | `noreply@groovealo.com` |
| `API_PORT` | Puerto del backend | `3001` |
| `CORS_ORIGIN` | URL del frontend (CORS) | `http://localhost:5173` |

### 4. Levantar servicios con Docker

```bash
npm run db:up
```

Esto inicia PostgreSQL 16 en el puerto `5432` y Redis 7 en el puerto `6379`.

### 5. Ejecutar migraciones y seeds

```bash
npm run db:migrate
npm run db:seed
```

O todo de una vez (incluyendo Docker):

```bash
npm run setup
```

### 6. Iniciar en modo desarrollo

```bash
npm run dev
```

Esto levanta concurrentemente:
- **Server** en `http://localhost:3001`
- **App** en `http://localhost:5173` (con proxy automático a `/api` → server)

## Scripts disponibles

| Script | Descripción |
|---|---|
| `npm run dev` | Inicia server + app en modo desarrollo |
| `npm run dev:server` | Solo el backend (con `--watch`) |
| `npm run dev:app` | Solo el frontend (Vite dev server) |
| `npm run setup` | Docker + migraciones + seeds de una vez |
| `npm run db:up` | Inicia contenedores PostgreSQL + Redis |
| `npm run db:down` | Detiene contenedores |
| `npm run db:migrate` | Ejecuta migraciones pendientes |
| `npm run db:seed` | Ejecuta seeds |
| `npm run build` | Build de producción (shared → server + app) |
| `npm run test` | Ejecuta tests con Vitest |
| `npm run lint` | Lint con ESLint |
| `npm run format` | Formatea con Prettier |

### Crear una nueva migración

```bash
npm run migrate:make -w server -- <nombre_migracion>
```

### Ejecutar un test específico

```bash
npx vitest run <ruta/al/archivo.test.js>
```

## API

Todos los endpoints están bajo `/api/v1/`:

| Prefijo | Auth | Descripción |
|---|---|---|
| `/api/v1/public/*` | Ninguna | Catálogo, tiendas, detalle de beats, categorías |
| `/api/v1/auth/*` | Ninguna | Registro, login, refresh token |
| `/api/v1/me/*` | JWT + rol beatmaker | Dashboard, CRUD de beats, licencias, reservas |
| `/api/v1/admin/*` | JWT + rol platform_admin | Gestión de categorías |

Health check: `GET /api/v1/health`

## Autenticación

- **Access token**: JWT con expiración de 15 minutos, almacenado en memoria del cliente
- **Refresh token**: Cookie HttpOnly con TTL de 30 días, hash guardado en DB
- **Rotación**: Al hacer refresh se revoca el token anterior y se emite uno nuevo
- **Auto-refresh**: El frontend detecta 401, llama al endpoint de refresh y reintenta el request

## Licencia

Privado.
