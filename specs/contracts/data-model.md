# Data Model — Bosquejo de entidades

> Modelo conceptual del dominio. No es un esquema SQL definitivo — es el **contrato lógico** que las specs de features y la API deben respetar. Vocabulario según `01-glossary.md`.
>
> Notación: `*` = requerido, `?` = opcional, `[]` = lista.

---

## 1. Diagrama de relaciones (alto nivel)

```
   platform_admin ─── modera ──▶ beatmaker, beat, category
                                      │
                                      ▼
   beatmaker (1) ───── tiene (1) ─── store
       │
       └── publica (N) ──▶ beat (1) ── pertenece a (1) ──▶ category
                             │
                             ├── tiene (N) ──▶ license
                             ├── tiene (1) ──▶ cover (imagen)
                             ├── tiene (1) ──▶ preview (audio 15s)
                             └── tiene (1) ──▶ master_file (audio completo, privado)

   buyer / visitor ── crea (N) ──▶ reservation (1) ──▶ beat
                                         └──▶ license (tipo elegido)
```

---

## 2. Entidades

### 2.1 `beatmaker`

Vendedor registrado.

| Campo | Tipo | Notas |
|---|---|---|
| `id` * | uuid | PK |
| `email` * | string, único | para login y notificaciones |
| `password_hash` * | string | bcrypt/argon2 |
| `display_name` * | string | nombre público de la tienda |
| `slug` * | string, único | usado en URL `/store/{slug}` |
| `bio` ? | text | descripción corta |
| `avatar_url` ? | string | imagen de perfil |
| `contact_email` * | string | email que recibe reservas |
| `whatsapp_number` ? | string (E.164) | ej: `+5491122334455` |
| `social_links` ? | `social_link[]` | ver 2.2 |
| `status` * | enum: `active` \| `suspended` | moderación |
| `created_at` * | datetime | |
| `updated_at` * | datetime | |

**Reglas:**
- Al menos uno entre `contact_email` y `whatsapp_number` debe estar presente (sin canal de contacto no puede recibir reservas).
- `slug` se genera desde `display_name` y se puede editar.

### 2.2 `social_link` *(value object, embebido en `beatmaker`)*

| Campo | Tipo | Notas |
|---|---|---|
| `platform` * | enum: `instagram` \| `tiktok` \| `youtube` \| `spotify` \| `twitter` \| `other` | |
| `url` * | string (URL válida) | |
| `label` ? | string | texto custom si `platform = other` |

### 2.3 `store` *(derivado de `beatmaker`)*

No es una tabla separada — es la **proyección pública** del `beatmaker` + su lista de beats `published`. Se documenta acá porque aparece en la API como recurso propio (`GET /stores/{slug}`).

### 2.4 `category`

Género musical curado por el admin.

| Campo | Tipo | Notas |
|---|---|---|
| `id` * | uuid | PK |
| `slug` * | string, único | ej: `trap`, `drill` |
| `label` * | string | ej: `Trap` |
| `is_active` * | bool | admin puede desactivar sin borrar |
| `created_at` * | datetime | |

**Set inicial:** `trap`, `drill`, `rkt`, `reggaeton`, `boombap`, `rnb`, `pop`, `otros`.

### 2.5 `beat`

Unidad principal del catálogo.

| Campo | Tipo | Notas |
|---|---|---|
| `id` * | uuid | PK |
| `beatmaker_id` * | uuid → `beatmaker.id` | dueño |
| `title` * | string | extraído del filename o editado |
| `slug` * | string | único **por beatmaker** |
| `category_id` * | uuid → `category.id` | |
| `bpm` ? | int | 40–220 |
| `cover_url` * | string | URL a la imagen |
| `preview_url` * | string | URL al audio de 15s (público) |
| `master_storage_key` * | string | identificador interno del archivo completo (privado) |
| `preview_start_seconds` * | int | punto de inicio de la preview, default `30` |
| `status` * | enum: `draft` \| `published` \| `sold_exclusive` \| `unpublished` | |
| `published_at` ? | datetime | primera vez que pasó a `published` |
| `created_at` * | datetime | |
| `updated_at` * | datetime | |

**Reglas:**
- `status` solo puede pasar a `published` si tiene al menos una `license` activa.
- Pasa a `sold_exclusive` automáticamente cuando una `reservation` con `license_type = exclusive` se marca `confirmed`.
- `master_storage_key` **nunca** se expone en la API pública.

### 2.6 `license`

Condición de venta de un beat. Un beat tiene 1..N licencias.

| Campo | Tipo | Notas |
|---|---|---|
| `id` * | uuid | PK |
| `beat_id` * | uuid → `beat.id` | |
| `type` * | enum: `basic` \| `premium` \| `exclusive` | |
| `price_amount` * | decimal(10,2) | |
| `price_currency` * | enum: `ARS` \| `USD` | default `ARS` |
| `description` ? | text | detalle de derechos |
| `is_active` * | bool | permite desactivar sin borrar |
| `created_at` * | datetime | |

**Reglas:**
- Unicidad: `(beat_id, type)` — un beat no puede tener dos licencias del mismo tipo.
- Si `type = exclusive`, al confirmarse una reserva que la use, el beat pasa a `sold_exclusive` y todas las licencias quedan `is_active = false`.

### 2.7 `license_preset`

Plantilla de licencias que el beatmaker aplica rápido al subir beats.

| Campo | Tipo | Notas |
|---|---|---|
| `id` * | uuid | PK |
| `beatmaker_id` * | uuid → `beatmaker.id` | |
| `name` * | string | ej: "Mi set default" |
| `items` * | `license_preset_item[]` | embebido |
| `is_default` * | bool | uno por beatmaker |
| `created_at` * | datetime | |

**`license_preset_item` (value object):**

| Campo | Tipo |
|---|---|
| `type` * | enum: `basic` \| `premium` \| `exclusive` |
| `price_amount` * | decimal |
| `price_currency` * | enum |
| `description` ? | text |

### 2.8 `reservation`

Intención de compra.

| Campo | Tipo | Notas |
|---|---|---|
| `id` * | uuid | PK |
| `beat_id` * | uuid → `beat.id` | snapshot del beat al momento |
| `beatmaker_id` * | uuid → `beatmaker.id` | dueño destino del contacto |
| `license_id` * | uuid → `license.id` | |
| `license_type_snapshot` * | enum | copia al momento (por si cambia) |
| `price_snapshot` * | decimal | copia del precio al momento |
| `currency_snapshot` * | enum | |
| `buyer_name` * | string | puede ser visitor anónimo |
| `buyer_contact_channel` * | enum: `email` \| `whatsapp` | |
| `buyer_contact_value` * | string | el email o número según canal |
| `buyer_message` ? | text | mensaje opcional del buyer |
| `buyer_account_id` ? | uuid → `buyer.id` | si estaba logueado |
| `status` * | enum: `pending` \| `contacted` \| `confirmed` \| `cancelled` | |
| `status_notes` ? | text | el beatmaker puede dejar nota |
| `created_at` * | datetime | |
| `updated_at` * | datetime | |

**Reglas:**
- Snapshots (`license_type_snapshot`, `price_snapshot`) se copian al crear la reserva para que cambios posteriores en el beat no alteren el registro histórico.
- Solo el `beatmaker` dueño puede cambiar el `status`.
- Al pasar a `confirmed` con `license_type_snapshot = exclusive`, disparar la transición del beat a `sold_exclusive`.

### 2.9 `buyer` *(opcional, solo si crea cuenta)*

| Campo | Tipo | Notas |
|---|---|---|
| `id` * | uuid | PK |
| `email` * | string, único | |
| `password_hash` * | string | |
| `display_name` ? | string | |
| `created_at` * | datetime | |

**Regla:** las reservas pueden existir **sin** `buyer_account_id` (visitante anónimo).

### 2.10 `platform_admin`

| Campo | Tipo |
|---|---|
| `id` * | uuid |
| `email` * | string, único |
| `password_hash` * | string |
| `created_at` * | datetime |

---

## 3. Invariantes globales

1. **Un beat pertenece a un único beatmaker** y no puede transferirse en v1.
2. **Un beat publicado tiene ≥ 1 licencia activa.**
3. **`sold_exclusive` es terminal** en v1 (no se puede revertir manualmente sin intervención de admin).
4. **El `master_file` nunca se expone públicamente** — solo el `preview` es público.
5. **Las reservas son inmutables en sus snapshots**: cambiar el precio del beat no cambia reservas previas.
6. **Las categorías son un set curado**: un beat no puede tener una `category_id` que esté `is_active = false` en estado `published`.

---

## 4. Índices sugeridos (para cuando elijamos DB)

- `beat (status, category_id, published_at DESC)` — listado del catálogo filtrado.
- `beat (beatmaker_id, status)` — tienda del beatmaker.
- `reservation (beatmaker_id, status, created_at DESC)` — bandeja del panel.
- `beatmaker (slug)` — lookup público.
- `category (slug)` — lookup público.

---

## 5. Cuestiones abiertas

| # | Pregunta | Impacto |
|---|----------|---------|
| M1 | ¿Base de datos: PostgreSQL o MongoDB? | Afecta cómo modelamos `social_links`, `license_preset.items`. Recomendación por defecto: **PostgreSQL** (el dominio es relacional). |
| M2 | ¿Storage de archivos: S3 / R2 / local? | Afecta `cover_url`, `preview_url`, `master_storage_key`. Recomendación: **S3 o Cloudflare R2** con URLs firmadas para el master. |
| M3 | ¿Moneda única (ARS) o multi-moneda desde v1? | El modelo ya contempla `currency`, pero la UI puede simplificarse a ARS en v1. |
| M4 | ¿Soft delete para beats/beatmakers o hard delete? | Recomendación: **soft delete** vía `status = unpublished` / `suspended`. |

---

*Versión 0.1 — modelo conceptual alineado con la visión v0.2 y el glosario v0.1. Próximo paso: `contracts/api.md` con los endpoints REST que operan sobre estas entidades, o resolver M1–M4 antes.*
