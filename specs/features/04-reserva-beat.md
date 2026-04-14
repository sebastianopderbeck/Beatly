# Feature 04 — Reserva de beat

> Spec del flujo de **reserva**, el disparador del contacto entre buyer y beatmaker. Es la única vía de monetización en v1 (no hay checkout online).

---

## 1. Contexto

Cuando un buyer/visitor quiere un beat, crea una **reservation** eligiendo:
1. Qué **licencia** quiere (tipo + precio).
2. Por qué **canal de contacto** (mail o WhatsApp) prefiere hablar con el beatmaker.

La reserva:
- Se guarda en el backend con estado `pending`.
- Envía una notificación al beatmaker (mail, siempre; WhatsApp, via redirect).
- Devuelve al buyer un **link de contacto directo** (abrir WhatsApp con mensaje prellenado, o confirmación "te responderemos al mail").

La conversión de este flujo es la métrica crítica del marketplace.

## 2. User stories

- **US-04.1** Como *visitor*, quiero reservar un beat sin crear cuenta, para no tener fricción.
- **US-04.2** Como *buyer*, quiero elegir entre contactar por mail o WhatsApp, según mi preferencia.
- **US-04.3** Como *buyer*, quiero que al elegir WhatsApp se abra el chat con un mensaje prellenado, para no tener que escribir el contexto.
- **US-04.4** Como *buyer*, quiero ver claro qué licencia estoy reservando y su precio, para no tener sorpresas.
- **US-04.5** Como *beatmaker*, quiero recibir las reservas en mi panel con toda la info del buyer, para contactarlo.
- **US-04.6** Como *beatmaker*, quiero que cuando confirmo una reserva exclusiva, el beat salga automáticamente del catálogo.

## 3. Flujo principal

### 3.1 Desde la vista del buyer

```
[Detalle del beat o card]
       ↓
  Click en "Reservar"
       ↓
  Modal "Elegí tu licencia"
       ↓ (elige licencia)
  Modal "¿Cómo querés que te contactemos?"
       ├── WhatsApp → pide nombre + número + mensaje opcional
       │             ↓ POST /public/reservations
       │             ↓
       │    redirect a contact_redirect_url (wa.me/...?text=...)
       │
       └── Email → pide nombre + email + mensaje opcional
                     ↓ POST /public/reservations
                     ↓
                   pantalla "Listo, {beatmaker} te responderá a {email}"
```

### 3.2 Desde la vista del beatmaker

```
[seller_dashboard → Reservas]
       ↓
  Lista de reservas por estado
       ↓
  Click en una reserva → ver detalle
       ↓
  Cambiar estado:
    pending → contacted (manual)
    contacted → confirmed | cancelled
       ↓
  Si confirmed + license_type = exclusive:
    sistema transiciona el beat a sold_exclusive
    todas las licencias quedan is_active=false
```

## 4. Pantallas

### 4.1 Modal "Elegí tu licencia"

- Lista de licencias activas del beat (cards apilados).
- Cada card muestra: tipo, precio, moneda, descripción.
- Destacar la exclusiva con un badge *"Saca el beat del catálogo"*.
- Botón *Continuar* deshabilitado hasta seleccionar una.

### 4.2 Modal "¿Cómo querés que te contactemos?"

- Toggle grande: **WhatsApp** / **Email**.
- Formulario dinámico según canal.

Campos comunes: `buyer_name` (requerido), `buyer_message` (opcional, textarea).
Campos por canal:
- WhatsApp: `buyer_contact_value` = número (con país, validación E.164).
- Email: `buyer_contact_value` = email válido.

- Botón *Reservar*.
- Nota: *"No creamos cuenta. Tus datos solo se comparten con {beatmaker}."*

### 4.3 Pantalla de confirmación

- **WhatsApp:** botón destacado *"Abrir WhatsApp"* (abre `contact_redirect_url`). Debajo: texto *"Si no se abrió automáticamente, hacé click acá."*
- **Email:** ícono check + *"¡Listo! {beatmaker} te responderá a {email} pronto."*

### 4.4 Bandeja de reservas del beatmaker

- Tabs: `Pendientes` | `Contactadas` | `Confirmadas` | `Canceladas`.
- Tabla / lista con: fecha, beat (tapa + título), licencia, precio, buyer, canal, botón para contactar (abre mailto: o wa.me).
- Click en fila → panel lateral con detalle + botones de cambio de estado.

## 5. Mensaje prellenado de WhatsApp

Formato del texto (URL-encoded):

```
Hola {beatmaker.display_name}! Te escribo por el beat "{beat.title}"
({beat.category.label}{, bpm si existe}).
Quiero la licencia {license.type} ({price} {currency}).
{buyer_message si existe}
— {buyer_name}
```

URL final: `https://wa.me/{whatsapp_e164_sin_+}?text={url_encoded}`.

## 6. Notificación por email al beatmaker

Se envía siempre, incluso si el canal elegido fue WhatsApp (para tener trazabilidad).

Asunto: `Nueva reserva: {beat.title} — {license.type}`
Cuerpo (plano o HTML simple):
```
Nueva reserva en Beat Maker Manager

Beat: {beat.title} ({category})
Licencia: {license.type} — {price} {currency}
Buyer: {buyer_name}
Canal preferido: {channel}
Contacto: {contact_value}
Mensaje: {buyer_message || "—"}

Ver en el panel: {dashboard_url}/reservations/{id}
```

## 7. Criterios de aceptación (Gherkin)

```gherkin
Feature: Reserva de beat

Scenario: Reserva por WhatsApp
  Given un beat publicado con licencia "premium" a 15000 ARS
  And el beatmaker tiene whatsapp_number "+5491122334455"
  When el buyer elige la licencia premium
  And elige canal "whatsapp"
  And completa nombre "Lucia" y número "+5491199887766"
  And confirma la reserva
  Then se crea una reservation con status "pending"
  And license_type_snapshot = "premium"
  And price_snapshot = 15000
  And la respuesta incluye contact_redirect_url que apunta a wa.me/5491122334455
  And el texto del mensaje contiene "Lucia" y "premium"

Scenario: Reserva por email
  Given un beat publicado con licencia "basic"
  When el buyer elige canal "email" y completa "lucia@mail.com"
  And confirma la reserva
  Then se crea la reservation
  And el beatmaker recibe un email con los datos del buyer
  And el buyer ve la pantalla de confirmación

Scenario: No se puede reservar un beat no publicado
  Given un beat con status "draft" o "sold_exclusive" o "unpublished"
  When se intenta POST /public/reservations con ese beat_id
  Then la API responde 422 con error "beat_not_available"

Scenario: No se puede reservar con una licencia inactiva
  Given una licencia con is_active = false
  When se intenta reservar con esa license_id
  Then la API responde 422 con error "license_not_available"

Scenario: Beatmaker confirma reserva exclusiva
  Given un beat publicado con una reserva exclusiva en "contacted"
  When el beatmaker pasa la reserva a "confirmed"
  Then el beat pasa a status "sold_exclusive"
  And todas sus licencias pasan a is_active = false
  And el beat no aparece en GET /public/catalog

Scenario: Beatmaker confirma reserva no exclusiva
  Given un beat con una reserva "premium" en "contacted"
  When el beatmaker la pasa a "confirmed"
  Then el beat sigue en status "published"
  And las licencias siguen activas

Scenario: Rate limiting de reservas
  Given un IP que envió 10 reservas en el último minuto
  When intenta crear una nueva
  Then la API responde 429

Scenario: El buyer puede reservar sin estar logueado
  Given un visitor sin sesión
  When envía una reserva válida
  Then la reserva se crea con buyer_account_id = null
```

## 8. Edge cases

- **El beatmaker no tiene WhatsApp:** el toggle de WhatsApp aparece deshabilitado con tooltip *"Este beatmaker solo responde por email"*.
- **El buyer cierra el modal tras confirmar pero antes del redirect:** la reserva ya se creó. En su próxima visita (si está logueado) la ve en su historial.
- **Número de WhatsApp inválido:** validación E.164 en el form antes de habilitar *Reservar*.
- **Email de notificación falla al beatmaker:** la reserva se crea igual, se reintenta el envío 3 veces, después queda en log de errores. El buyer no se entera.
- **Beat se despublica entre que el buyer abrió el modal y confirmó:** la API responde 422, el frontend muestra *"Este beat ya no está disponible"* y cierra el modal.
- **Licencia exclusiva ya reservada y confirmada por otro:** mismo manejo, 422.
- **Doble submit del form:** deshabilitar botón al primer click.

## 9. Dependencias

- `POST /public/reservations` (ver `api.md` §4).
- `PATCH /me/reservations/{id}/status` (ver `api.md` §5).
- Entidades `reservation`, `license`, `beat` con transición a `sold_exclusive` (ver `data-model.md` §2.5, §2.8).
- Proveedor de email (ver ADR pendiente sobre email).

## 10. Métricas a loggear

- `reservation_created` con `{ beat_id, license_type, channel }`.
- `reservation_redirect_clicked` si el buyer abrió el link de WhatsApp.
- `reservation_status_changed` con `{ from, to }`.

## 11. Decisiones tomadas

- **Sin login obligatorio para reservar** — la fricción mataría conversión.
- **Email al beatmaker siempre** (aunque el canal elegido sea WhatsApp) — trazabilidad.
- **El mensaje de WhatsApp lo genera el backend** — consistencia y evita que el frontend conozca el número crudo.
- **La reserva es inmutable en sus snapshots** — cambiar precios después no afecta reservas previas.
- **No se notifica al buyer por email salvo confirmación** — evitamos spam.

## 12. Cuestiones abiertas

| # | Pregunta | Notas |
|---|----------|-------|
| F4.1 | ¿Captcha en el form? | Recomendación: **hCaptcha invisible** para abuso, solo si vemos bots. Postergar. |
| F4.2 | ¿Expirar reservas `pending` viejas automáticamente? | Ej: pasar a `cancelled` después de 30 días. Postergar a v1.1. |
| F4.3 | ¿El beatmaker puede marcar una reserva como confirmada sin haberla contactado? | Default: **sí**, no queremos forzar flujos. |

---

*Versión 0.1 — spec alineada con visión v0.2, glosario v0.1, data-model v0.1, api v0.1.*
