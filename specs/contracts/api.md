# API Contract — Endpoints REST

> Contrato de API entre el frontend (React + Vite) y el backend (Node). Vocabulario según `01-glossary.md`, entidades según `contracts/data-model.md`.
>
> Convenciones:
> - Base URL: `/api/v1`
> - JSON en request y response (salvo uploads multipart).
> - Autenticación: `Authorization: Bearer {jwt}` para rutas privadas.
> - Códigos: `200` OK, `201` created, `204` no content, `400` validación, `401` no auth, `403` sin permiso, `404` no existe, `409` conflicto de estado, `422` regla de dominio violada.

---

## 1. Grupos de endpoints

| Grupo | Prefijo | Quién accede |
|---|---|---|
| Público | `/api/v1/public/*` | cualquiera (visitor) |
| Auth | `/api/v1/auth/*` | cualquiera |
| Beatmaker | `/api/v1/me/*` | beatmaker autenticado |
| Buyer | `/api/v1/buyer/*` | buyer autenticado |
| Admin | `/api/v1/admin/*` | platform_admin |

---

## 2. Autenticación

### `POST /auth/register/beatmaker`
Registro de beatmaker.
**Body:** `{ email, password, display_name, contact_email, whatsapp_number? }`
**200:** `{ beatmaker, token }`

### `POST /auth/register/buyer`
Registro de buyer (opcional, para tener historial).
**Body:** `{ email, password, display_name? }`
**200:** `{ buyer, token }`

### `POST /auth/login`
**Body:** `{ email, password, role: 'beatmaker' | 'buyer' | 'platform_admin' }`
**200:** `{ token, role, profile }`

### `POST /auth/logout`
**204**

### `GET /auth/me`
Devuelve el perfil según el token.

---

## 3. Público — Catálogo

### `GET /public/catalog`
Listado paginado de beats publicados.
**Query:** `?category={slug}&beatmaker={slug}&min_price=&max_price=&bpm_min=&bpm_max=&sort=newest|price_asc|price_desc&page=1&page_size=20`
**200:**
```json
{
  "items": [
    {
      "id": "...",
      "title": "Dark Soul",
      "slug": "dark-soul",
      "bpm": 140,
      "cover_url": "...",
      "preview_url": "...",
      "category": { "slug": "trap", "label": "Trap" },
      "beatmaker": { "slug": "juanbeats", "display_name": "Juan Beats" },
      "licenses": [
        { "type": "basic", "price_amount": 5000, "price_currency": "ARS" },
        { "type": "premium", "price_amount": 15000, "price_currency": "ARS" }
      ]
    }
  ],
  "page": 1,
  "page_size": 20,
  "total": 153
}
```

### `GET /public/beats/{beatmaker_slug}/{beat_slug}`
Detalle público de un beat.
**200:** objeto `beat` con licencias activas. Nunca incluye `master_storage_key`.
**404:** si el beat no existe o no está `published`.

### `GET /public/stores/{slug}`
Tienda pública del beatmaker.
**200:** `{ beatmaker: {...perfil público}, beats: [...published] }`

### `GET /public/categories`
Listado de categorías activas (para filtros y menús).
**200:** `[{ slug, label }, ...]`

---

## 4. Público — Reservas

### `POST /public/reservations`
Crear una reserva (buyer o visitor).
**Body:**
```json
{
  "beat_id": "...",
  "license_id": "...",
  "buyer_name": "Lucia",
  "buyer_contact_channel": "whatsapp",
  "buyer_contact_value": "+5491122334455",
  "buyer_message": "me encantó!"
}
```
**201:**
```json
{
  "id": "...",
  "status": "pending",
  "contact_redirect_url": "https://wa.me/5491122334455?text=Hola%20Juan..."
}
```

**Reglas:**
- Si `buyer_contact_channel = whatsapp`, el backend genera un `contact_redirect_url` con el mensaje prellenado hacia el WhatsApp del beatmaker.
- Si `buyer_contact_channel = email`, el backend dispara un email al beatmaker y opcionalmente al buyer.
- Rechaza con `422` si el beat no está `published` o la licencia no está activa.

---

## 5. Beatmaker — `/me`

Todas requieren rol `beatmaker`.

### `GET /me/profile`
Perfil propio.

### `PATCH /me/profile`
Editar `display_name`, `slug`, `bio`, `avatar_url`, `contact_email`, `whatsapp_number`, `social_links`.

### `GET /me/beats`
Listado de los beats propios con cualquier `status`.
**Query:** `?status=draft|published|sold_exclusive|unpublished&page=&page_size=`

### `POST /me/beats`
Crear un beat (paso 1 — metadatos). Típicamente se llama después de `POST /me/beats/uploads/audio` y `POST /me/beats/uploads/cover`.
**Body:**
```json
{
  "title": "Dark Soul",
  "category_id": "...",
  "bpm": 140,
  "cover_upload_id": "...",
  "master_upload_id": "...",
  "preview_start_seconds": 30,
  "licenses": [
    { "type": "basic", "price_amount": 5000, "price_currency": "ARS" },
    { "type": "premium", "price_amount": 15000, "price_currency": "ARS" }
  ]
}
```
**201:** beat con `status = draft`.

### `POST /me/beats/uploads/audio` (multipart)
Sube el archivo de audio completo.
**Body:** `file` (mp3/wav)
**201:** `{ upload_id, parsed_filename: { category_slug?, title?, bpm? } }`
El `parsed_filename` viene del `filename_parser` (convención `{category}-{name}-{bpm}.mp3`).

### `POST /me/beats/uploads/cover` (multipart)
Sube la tapa.
**201:** `{ upload_id, url }`

### `PATCH /me/beats/{id}`
Editar metadatos del beat (solo si no está `sold_exclusive`).

### `POST /me/beats/{id}/publish`
Transición `draft → published`.
**422:** si no tiene licencias activas.

### `POST /me/beats/{id}/unpublish`
Transición `published → unpublished`.

### `DELETE /me/beats/{id}`
Soft delete (marca `unpublished` y archiva). No borra master para preservar historial.

### `POST /me/beats/{id}/licenses`
Agregar una licencia. **Conflicto 409** si ya existe ese `type`.

### `PATCH /me/beats/{id}/licenses/{license_id}`
Editar precio/descripción/`is_active`.

### `GET /me/license-presets`
Listado de presets propios.

### `POST /me/license-presets`
Crear preset.

### `PATCH /me/license-presets/{id}`
Editar.

### `POST /me/license-presets/{id}/apply/{beat_id}`
Aplicar preset a un beat (reemplaza sus licencias).

### `GET /me/reservations`
Reservas recibidas.
**Query:** `?status=pending|contacted|confirmed|cancelled&page=&page_size=`

### `PATCH /me/reservations/{id}/status`
Cambiar estado.
**Body:** `{ status: 'contacted' | 'confirmed' | 'cancelled', notes? }`
**Efecto:** si pasa a `confirmed` y la licencia era `exclusive`, dispara la transición del beat a `sold_exclusive`.

---

## 6. Buyer — `/buyer`

Requiere rol `buyer`.

### `GET /buyer/reservations`
Reservas propias (solo las creadas con sesión iniciada).

---

## 7. Admin — `/admin`

Requiere rol `platform_admin`.

### `GET /admin/beatmakers`
Listado con filtros de estado.

### `PATCH /admin/beatmakers/{id}/status`
**Body:** `{ status: 'active' | 'suspended' }`

### `GET /admin/beats`
Listado global (todos los beatmakers).

### `PATCH /admin/beats/{id}/status`
Despublicar por moderación: `status = unpublished`.

### `GET /admin/categories`
### `POST /admin/categories`
**Body:** `{ slug, label }`
### `PATCH /admin/categories/{id}`
**Body:** `{ label?, is_active? }`

---

## 8. Reglas transversales

### Errores
Formato uniforme:
```json
{
  "error": {
    "code": "beat_not_publishable",
    "message": "El beat necesita al menos una licencia activa para publicarse.",
    "field": "licenses"
  }
}
```

### Paginación
Toda lista acepta `page` y `page_size` y devuelve `{ items, page, page_size, total }`.

### Orden por defecto
`newest` (created_at DESC) salvo indicación contraria.

### Rate limiting
- `POST /public/reservations`: 10/min por IP.
- `POST /auth/login`: 5/min por IP por email.

### Archivos
- `preview_url`: URL pública directa (CDN).
- `master_storage_key`: **nunca** se devuelve en la API pública. Solo rutas internas privilegiadas lo ven.
- `cover_url`: URL pública directa.

---

## 9. Cuestiones abiertas

| # | Pregunta | Impacto |
|---|----------|---------|
| A1 | ¿JWT stateless o sesiones en DB? | Simplicidad vs revocación. Recomendación: **JWT corto + refresh token en DB**. |
| A2 | ¿Envío de email: SMTP propio, Resend, SendGrid? | ADR separado. |
| A3 | ¿La generación de preview de 15s se hace **sync** al subir o **async** (queue)? | Impacta UX del panel. Recomendación: **async con webhook/polling**. |
| A4 | ¿Versión de API en path (`/v1`) o header? | Elegimos **path** por simplicidad. |

---

*Versión 0.1 — contrato inicial alineado con visión v0.2, glosario v0.1 y data-model v0.1. Próximo paso: specs de features individuales en `specs/features/` o ADRs clave para resolver A1–A4 y M1–M4.*
