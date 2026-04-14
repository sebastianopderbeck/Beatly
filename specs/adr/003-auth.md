# ADR-003 — Autenticación y autorización

> **Estado:** Aceptada
> **Fecha:** 2026-04-13
> **Contexto:** Definir cómo se autentican los distintos roles (beatmaker, buyer, platform_admin) y cómo se protegen las rutas de la API.

---

## 1. Decisión

### 1.1 Estrategia: JWT access token + refresh token en DB

| Token | Almacenamiento | TTL | Propósito |
|---|---|---|---|
| Access token (JWT) | `Authorization: Bearer {jwt}` en cada request | **15 minutos** | Autenticación stateless rápida |
| Refresh token | Cookie `httpOnly, secure, sameSite=strict` + registro en tabla `refresh_tokens` | **30 días** | Renovar access tokens sin re-login |

### 1.2 Payload del JWT (access token)

```json
{
  "sub": "uuid-del-usuario",
  "role": "beatmaker",
  "email": "juan@mail.com",
  "iat": 1713000000,
  "exp": 1713000900
}
```

Campos mínimos para que el middleware de autorización pueda decidir sin ir a DB.

### 1.3 Flujo de autenticación

```
[Login]
POST /auth/login { email, password, role }
       ↓
1. Buscar usuario por email + role
2. Comparar password con bcrypt.compare()
3. Si ok:
   - Generar access token (JWT, 15 min)
   - Generar refresh token (random 256 bits, guardar hash en DB)
   - Setear refresh token como cookie httpOnly
       ↓
200 { token: "jwt...", role: "beatmaker", profile: {...} }
```

```
[Refresh]
POST /auth/refresh (cookie refresh_token)
       ↓
1. Leer refresh token de la cookie
2. Buscar hash en tabla refresh_tokens
3. Validar que no esté expirado ni revocado
4. Generar nuevo access token
5. Opcionalmente: rotar refresh token (invalidar el anterior, emitir uno nuevo)
       ↓
200 { token: "nuevo-jwt..." }
```

```
[Logout]
POST /auth/logout (cookie refresh_token + Bearer access_token)
       ↓
1. Revocar refresh token en DB (marcar revoked_at)
2. Borrar cookie
       ↓
204
```

### 1.4 Registro

```
[Registro beatmaker]
POST /auth/register/beatmaker { email, password, display_name, contact_email, whatsapp_number? }
       ↓
1. Validar unicidad de email
2. Hash password con bcrypt (rounds=12)
3. Crear beatmaker en DB con status=active
4. Generar slug desde display_name
5. Login automático (generar tokens)
       ↓
201 { beatmaker, token }
```

```
[Registro buyer]
POST /auth/register/buyer { email, password, display_name? }
       ↓
Similar al de beatmaker pero con menos campos.
```

### 1.5 Platform admin

Los admins **no se registran** por la API pública. Se crean vía seed de DB o comando CLI. Esto evita que alguien se registre como admin.

## 2. Autorización (middleware)

### 2.1 Middleware stack

```
authenticateToken → (req.user = { sub, role, email })
       ↓
authorizeRole('beatmaker') → verifica req.user.role
       ↓
handler
```

### 2.2 Reglas por grupo de rutas

| Prefijo | Auth requerida | Roles permitidos |
|---|---|---|
| `/api/v1/public/*` | No | cualquiera |
| `/api/v1/auth/*` | No (excepto `/auth/me`, `/auth/logout`) | cualquiera |
| `/api/v1/me/*` | Sí | `beatmaker` |
| `/api/v1/buyer/*` | Sí | `buyer` |
| `/api/v1/admin/*` | Sí | `platform_admin` |

### 2.3 Ownership check

Además del role, ciertas operaciones requieren **ownership**:
- `PATCH /me/beats/{id}` → el beat debe pertenecer al `beatmaker_id` del token.
- `PATCH /me/reservations/{id}/status` → la reserva debe estar dirigida al beatmaker del token.

Esto se valida en el handler o service, no en el middleware genérico.

## 3. Seguridad

### 3.1 Password

- Hash: **bcrypt** con salt rounds = 12.
- Requisitos mínimos: 8 caracteres. Sin requisitos de complejidad (la evidencia dice que no ayudan).
- No se almacena ni loggea el password en texto plano jamás.

### 3.2 Rate limiting

| Ruta | Límite | Ventana |
|---|---|---|
| `POST /auth/login` | 5 por email por IP | 1 minuto |
| `POST /auth/register/*` | 3 por IP | 10 minutos |
| `POST /auth/refresh` | 10 por IP | 1 minuto |

Implementación: `express-rate-limit` con store en Redis (reutilizamos el Redis de BullMQ).

### 3.3 Protección contra ataques comunes

| Ataque | Mitigación |
|---|---|
| Brute force login | Rate limiting + bcrypt slow hash |
| Token theft (XSS) | Access token en memory (no localStorage). Refresh en httpOnly cookie. |
| CSRF | `sameSite=strict` en cookie + access token en header (no cookie) |
| Token replay | Access token corto (15 min) + refresh rotation |
| Enumeration (saber si un email existe) | Respuesta genérica: "Credenciales inválidas" (no "email no encontrado") |

### 3.4 Frontend: almacenamiento de tokens

- **Access token:** en memoria (variable JS). Se pierde al cerrar pestaña → el refresh token lo renueva.
- **Refresh token:** cookie `httpOnly` (inaccesible desde JS).
- **Nunca en localStorage ni sessionStorage** (vulnerable a XSS).

### 3.5 CORS

```javascript
cors({
  origin: ['https://beatmakerapp.com'],
  credentials: true,           // para enviar cookies
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
})
```

En dev: `origin: 'http://localhost:5173'` (Vite dev server).

## 4. Tabla `refresh_tokens`

| Campo | Tipo | Notas |
|---|---|---|
| `id` | uuid | PK |
| `user_id` | uuid | FK a beatmaker/buyer/platform_admin |
| `user_role` | enum | `beatmaker` / `buyer` / `platform_admin` |
| `token_hash` | string | SHA-256 del refresh token |
| `expires_at` | datetime | 30 días desde creación |
| `revoked_at` | datetime, nullable | se llena al logout o rotación |
| `created_at` | datetime | |
| `user_agent` | string, nullable | para mostrar sesiones activas en v2 |

## 5. Flujo en el frontend

```
[App carga]
  ↓
¿Hay refresh token cookie? (no lo sabemos desde JS, pero intentamos refresh)
  ↓
POST /auth/refresh
  ├── 200 → guardar access token en memoria → usuario autenticado
  └── 401 → usuario no autenticado → modo visitor
  ↓
[Cada API call]
  ↓
Authorization: Bearer {accessToken}
  ├── 200 → ok
  └── 401 → intentar refresh
       ├── 200 → reintentar request original con nuevo token
       └── 401 → redirect a login
```

Implementado como **interceptor** en el API client (fetch wrapper en `/services`).

## 6. OAuth / social login

**Fuera de v1.** Si se agrega:
- Google OAuth2 sería el candidato principal.
- Se integra como una fuente de identidad alternativa; el JWT + refresh flow sigue igual.
- El usuario OAuth no tiene password.

## 7. Alternativas descartadas

- **Sesiones server-side (express-session + Redis):** más simple pero acopla front y back, dificulta deploy en múltiples instancias sin sticky sessions.
- **JWT solo (sin refresh token):** si el TTL es largo, el riesgo de token robado es alto. Si es corto, el usuario tiene que re-loguearse constantemente.
- **Passport.js:** abstracción pesada para lo que necesitamos. Un middleware custom de 30 líneas es suficiente.
- **Auth-as-a-service (Auth0, Clerk, Supabase Auth):** viable pero agrega dependencia externa, costo a escala, y complejidad para features custom (roles, ownership).

## 8. Consecuencias

- **Positivas:** stateless en el hot path (no consulta DB por request), revocable (refresh token en DB), seguro contra XSS/CSRF, simple de implementar.
- **Negativas:** necesita Redis para rate limiting, el interceptor de refresh en el frontend agrega complejidad, no se puede revocar un access token antes de su expiración (mitigado por TTL corto de 15 min).

---

*ADR aprobada para MVP v1.*
