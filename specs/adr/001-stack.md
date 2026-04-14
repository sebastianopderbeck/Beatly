# ADR-001 — Stack técnico y estructura de proyecto

> **Estado:** Aceptada
> **Fecha:** 2026-04-13
> **Contexto:** Definir el stack, la estructura de carpetas y las convenciones del proyecto Beat Maker Manager.

---

## 1. Decisión

### 1.1 Stack

| Capa | Tecnología | Versión mínima |
|---|---|---|
| Frontend | React + Vite | React 18+, Vite 5+ |
| UI Components | Material UI (MUI) + MUI Icons | MUI 5+ |
| PWA | vite-plugin-pwa (Workbox) | 0.17+ |
| Backend | Node.js + Express | Node 20 LTS, Express 4 |
| Base de datos | PostgreSQL | 16+ |
| ORM / Query builder | Knex.js | 3+ |
| Validación | Zod | 3+ |
| Auth | JWT (access token) + refresh token en DB | jsonwebtoken + bcrypt |
| Queue (jobs async) | BullMQ + Redis | BullMQ 5+, Redis 7+ |
| Audio processing | ffmpeg (via fluent-ffmpeg) | ffmpeg 6+ |
| Storage de archivos | Cloudflare R2 (compatible S3) | — |
| CDN | Cloudflare (viene con R2) | — |
| Email | Resend | — |
| Testing | Vitest (unit + integration), Playwright (e2e) | — |
| Linting | ESLint + Prettier | — |
| Deploy | A definir (Vercel frontend, Railway/Fly backend, o mono-deploy) | — |

### 1.2 Paradigma

**Programación funcional**. Concretamente:
- Funciones puras siempre que sea posible.
- Sin clases. Módulos exportan funciones.
- Inmutabilidad por convención (spread, `Object.freeze` donde sea crítico).
- Composición de funciones con pipes/flow (lodash/fp o manual).
- Side effects aislados en los bordes (handlers HTTP, repositorios, servicios externos).
- React: solo functional components con hooks. Cero class components.

### 1.3 Monorepo vs Multi-repo

**Monorepo con workspaces de npm**. Razón: frontend y backend comparten tipos (Zod schemas) y el proyecto es un solo equipo.

```
beat-maker-manager/
├── specs/                      ← specs SDD (ya creada)
├── packages/
│   ├── shared/                 ← tipos, schemas Zod, constantes
│   │   ├── src/
│   │   │   ├── schemas/        ← beat.schema.js, license.schema.js, etc.
│   │   │   ├── constants/      ← categories, licenseTypes, statuses
│   │   │   └── index.js
│   │   └── package.json
│   ├── api/                    ← backend Node + Express
│   │   ├── src/
│   │   │   ├── modules/        ← un módulo por bounded context
│   │   │   │   ├── auth/
│   │   │   │   │   ├── auth.routes.js
│   │   │   │   │   ├── auth.handlers.js
│   │   │   │   │   ├── auth.service.js
│   │   │   │   │   └── auth.repository.js
│   │   │   │   ├── beats/
│   │   │   │   │   ├── beats.routes.js
│   │   │   │   │   ├── beats.handlers.js
│   │   │   │   │   ├── beats.service.js
│   │   │   │   │   ├── beats.repository.js
│   │   │   │   │   └── filename-parser.js
│   │   │   │   ├── licenses/
│   │   │   │   ├── reservations/
│   │   │   │   ├── beatmakers/
│   │   │   │   ├── categories/
│   │   │   │   └── admin/
│   │   │   ├── jobs/           ← workers de BullMQ
│   │   │   │   └── generate-preview.job.js
│   │   │   ├── middleware/     ← auth, error handler, rate limiter
│   │   │   ├── storage/        ← adaptador S3/R2
│   │   │   ├── email/          ← adaptador Resend
│   │   │   ├── db/
│   │   │   │   ├── knexfile.js
│   │   │   │   └── migrations/
│   │   │   ├── config/         ← env vars, constantes de entorno
│   │   │   └── app.js          ← setup Express
│   │   ├── tests/
│   │   └── package.json
│   └── web/                    ← frontend React + Vite
│       ├── public/
│       │   ├── manifest.json
│       │   ├── icons/
│       │   └── offline.html
│       ├── src/
│       │   ├── pages/          ← rutas (catálogo, detalle, tienda, dashboard)
│       │   ├── components/     ← componentes compartidos
│       │   │   ├── BeatCard/
│       │   │   ├── PreviewPlayer/
│       │   │   ├── LicenseSelector/
│       │   │   ├── ReservationModal/
│       │   │   ├── FilterBar/
│       │   │   └── Layout/
│       │   ├── hooks/          ← custom hooks
│       │   │   ├── usePreviewPlayer.js
│       │   │   ├── useCatalog.js
│       │   │   └── useAuth.js
│       │   ├── contexts/       ← React contexts
│       │   │   ├── AuthContext.js
│       │   │   └── PreviewPlayerContext.js
│       │   ├── services/       ← API client (fetch wrappers)
│       │   ├── utils/
│       │   └── main.jsx
│       ├── tests/
│       └── package.json
├── .env.example
├── .eslintrc.js
├── .prettierrc
├── package.json                ← workspaces root
└── README.md
```

## 2. Justificación

### ¿Por qué PostgreSQL y no MongoDB?

El dominio es **relacional** (beatmaker → beats → licenses → reservations). Las queries principales son filtros combinados con JOINs (catálogo por categoría + beatmaker + rango de precio). Postgres maneja esto mejor que Mongo. Los pocos campos semi-estructurados (`social_links`, `license_preset.items`) se resuelven con `jsonb`.

### ¿Por qué Knex y no un ORM completo (Prisma, TypeORM)?

- Knex es un query builder, no un ORM. Se alinea con el paradigma funcional: no hay modelos-clase, solo funciones que ejecutan queries.
- Migraciones con Knex son simples y explícitas.
- Prisma sería la alternativa más razonable si queremos type safety con TypeScript en el futuro.

### ¿Por qué Cloudflare R2 y no AWS S3?

- R2 no cobra egress (transferencia de salida). Para una app que sirve muchas previews y covers, esto puede ser significativo.
- API compatible con S3, así que migrar es trivial.
- CDN de Cloudflare incluido.

### ¿Por qué Resend para email?

- API moderna, SDK en Node, plan free generoso (100 emails/día).
- Alternativas: SendGrid (más maduro pero más complejo), SMTP propio (más ops).

### ¿Por qué BullMQ y no procesar sync?

La generación de preview con ffmpeg puede tardar 5-10s. Bloquear el request de upload durante ese tiempo da mala UX. Con BullMQ el upload responde inmediato y el job corre en background.

### ¿Por qué Zod en shared?

- Valida en frontend (forms) y backend (handlers) con el mismo schema.
- Funcional, composable, sin decorators ni clases.

## 3. Convenciones de código

### Naming

| Elemento | Convención | Ejemplo |
|---|---|---|
| Archivos | kebab-case | `beat-card.jsx`, `beats.service.js` |
| Funciones | camelCase | `findPublishedBeats`, `parseFilename` |
| Constantes | SCREAMING_SNAKE | `MAX_PREVIEW_DURATION`, `LICENSE_TYPES` |
| Componentes React | PascalCase | `BeatCard`, `FilterBar` |
| Tablas DB | snake_case plural | `beats`, `license_presets` |
| Columnas DB | snake_case | `preview_start_seconds`, `created_at` |
| Endpoints | kebab-case | `/me/license-presets` |
| Env vars | SCREAMING_SNAKE | `DATABASE_URL`, `R2_BUCKET` |

### Módulos del backend

Cada módulo sigue la estructura:
- `*.routes.js` — define las rutas Express.
- `*.handlers.js` — funciones que reciben `(req, res)`, validan input con Zod, llaman al service.
- `*.service.js` — lógica de negocio pura (recibe datos, devuelve datos o errores).
- `*.repository.js` — queries a la DB via Knex. Única capa que habla con la DB.

Dependencias: `routes → handlers → service → repository`. Nunca al revés.

### Frontend

- Cada componente en su carpeta: `ComponentName/index.jsx` + `ComponentName.test.jsx`.
- Hooks custom en `/hooks`.
- API calls en `/services` (nunca directamente en componentes).
- Estado global mínimo (contexts para auth y preview player; el resto con hooks locales o React Query).

## 4. Consecuencias

- **Positivas:** stack familiar del ecosistema JS, shared types entre front y back, deploy flexible, costos bajos (R2 free tier, Resend free tier).
- **Negativas:** sin TypeScript en v1 (decisión de velocidad), Knex requiere más disciplina que un ORM con tipos, BullMQ necesita Redis (un servicio más para deployar).

## 5. Revisión futura

- Evaluar migración a **TypeScript** si el equipo crece o el codebase supera ~50 archivos por package.
- Evaluar **React Query / TanStack Query** para el manejo de cache y estados de las API calls en el frontend.
- Evaluar **Prisma** si los queries se vuelven complejos y necesitamos type safety.

---

*ADR aprobada para MVP v1.*
