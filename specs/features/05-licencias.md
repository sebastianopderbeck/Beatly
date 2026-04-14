# Feature 05 — Gestión de licencias

> Spec del sistema de **licenciamiento por beat**: definición de tipos, precios, presets reutilizables y la lógica de exclusividad.

---

## 1. Contexto

Las licencias son el modelo de monetización del marketplace. Un beatmaker puede vender el mismo beat múltiples veces bajo licencias no exclusivas (`basic`, `premium`), o una sola vez bajo licencia `exclusive` (que retira el beat del catálogo).

La flexibilidad debe estar en la **configuración por beat**, pero sin que sea tedioso — para eso existen los **license presets**.

## 2. User stories

- **US-05.1** Como *beatmaker*, quiero definir las licencias de cada beat con tipo, precio y descripción, para que el buyer vea las opciones claras.
- **US-05.2** Como *beatmaker*, quiero crear un preset de licencias con precios por defecto, para aplicarlo rápido a nuevos beats.
- **US-05.3** Como *beatmaker*, quiero marcar un preset como default, para que se precargue automáticamente al subir.
- **US-05.4** Como *beatmaker*, quiero poder overridear los precios de un beat individual sin afectar el preset.
- **US-05.5** Como *beatmaker*, quiero poder desactivar una licencia sin borrarla, para que no se muestre al buyer pero el historial quede.
- **US-05.6** Como *visitor*, quiero ver las licencias disponibles de un beat con precio y descripción, para elegir la que me conviene.
- **US-05.7** Como *visitor*, quiero que la licencia exclusiva indique claramente que es única y más cara, para tomar una decisión informada.

## 3. Tipos de licencia

| Tipo | Código | Descripción sugerida por defecto | Multi-venta | Exclusividad |
|---|---|---|---|---|
| Básica | `basic` | Uso no comercial. Streams limitados. Crédito obligatorio al productor. | Sí | No |
| Premium | `premium` | Uso comercial. Streams ilimitados. Stems opcionales (si el beatmaker los ofrece). | Sí | No |
| Exclusiva | `exclusive` | Derechos exclusivos. El beat se retira del catálogo. Propiedad transferida al buyer. | **No** (una sola vez) | **Sí** |

Estas descripciones son **sugeridas** — el beatmaker puede editarlas libremente por beat.

## 4. Flujos

### 4.1 Configuración de licencias al subir un beat

Ver `06-admin-subida-beats.md` §6.3. En resumen:

```
Step 3 del wizard
  ├── "Usar preset default" → licencias precargadas, editable inline
  └── "Configurar manual" → formulario vacío + botón "+ Agregar licencia"
```

### 4.2 Edición de licencias post-publicación

```
seller_dashboard → Mis beats → click en beat → tab "Licencias"
  ↓
  Tabla de licencias del beat:
    | Tipo | Precio | Moneda | Activa | Acciones |
    | basic | 5000 | ARS | ✓ | editar / desactivar |
  ↓
  Botón "+ Agregar licencia" (solo para tipos que no existen ya)
  ↓
  Edición inline: cambiar precio, descripción, toggle is_active
```

### 4.3 Gestión de presets

```
seller_dashboard → Mis presets de licencia
  ↓
  Lista de presets (uno marcado como default)
  ↓
  Crear / editar preset:
    nombre, items [{ type, price, currency, description }]
    toggle "preset por defecto"
```

### 4.4 Flujo de exclusividad

```
Beatmaker confirma reserva con license_type = exclusive
       ↓
Sistema:
  1. beat.status → "sold_exclusive"
  2. todas las licenses del beat → is_active = false
  3. reservas pendientes del mismo beat → quedan como "pending"
     (el beatmaker debe cancelarlas manualmente o contactar al buyer)
       ↓
Beat desaparece del catálogo
```

## 5. Vista pública de licencias (buyer)

### 5.1 En la beat card (catálogo)

- Solo muestra: *"Desde ${min_price} {currency}"* (precio mínimo de las licencias activas).

### 5.2 En el detalle del beat

- Lista completa de licencias activas:
  ```
  ┌─────────────────────────────────────────┐
  │ ○ Básica — $5.000 ARS                  │
  │   Uso no comercial. Crédito obligatorio.│
  ├─────────────────────────────────────────┤
  │ ○ Premium — $15.000 ARS                │
  │   Uso comercial. Streams ilimitados.    │
  ├─────────────────────────────────────────┤
  │ ★ Exclusiva — $50.000 ARS              │
  │   Derechos exclusivos. Este beat se     │
  │   retira del catálogo al confirmarse.   │
  └─────────────────────────────────────────┘
  ```
- La exclusiva tiene badge/ícono estrella y label *"Saca el beat del catálogo"*.
- Al seleccionar una, el botón "Reservar" lleva al modal de reserva precargado.

### 5.3 En el modal de reserva

- Muestra la licencia seleccionada como resumen: tipo + precio + moneda.
- No se puede cambiar sin volver atrás (evitar confusión).

## 6. Criterios de aceptación (Gherkin)

```gherkin
Feature: Gestión de licencias

# --- Beatmaker ---

Scenario: Crear beat con preset default
  Given el beatmaker tiene un preset "Mi default" con basic=5000 y premium=15000
  And el preset está marcado como is_default
  When sube un beat y llega al Step 3
  Then las licencias basic a 5000 y premium a 15000 aparecen precargadas

Scenario: Override de precio por beat
  Given un beat con licencia basic a 5000 (del preset)
  When el beatmaker cambia el precio a 7000
  Then el beat tiene basic a 7000
  And el preset sigue con basic a 5000 (no se modificó)

Scenario: Un beat no puede tener dos licencias del mismo tipo
  Given un beat con licencia basic activa
  When el beatmaker intenta agregar otra licencia basic
  Then la API responde 409 "license_type_already_exists"

Scenario: Desactivar licencia
  Given un beat publicado con licencias basic y premium activas
  When el beatmaker desactiva la licencia premium
  Then premium.is_active = false
  And en el catálogo público solo se muestra basic

Scenario: No se puede publicar sin licencias activas
  Given un beat en draft sin licencias
  When el beatmaker intenta publicar
  Then la API responde 422 "beat_not_publishable"
  And el mensaje indica que necesita al menos 1 licencia activa

Scenario: Desactivar la última licencia despublica el beat
  Given un beat publicado con solo licencia basic activa
  When el beatmaker desactiva basic
  Then el beat pasa a status "unpublished"
  And se muestra un aviso "Tu beat fue despublicado porque no tiene licencias activas"

# --- Exclusividad ---

Scenario: Confirmar reserva exclusiva retira el beat
  Given un beat publicado con reserva exclusiva en "contacted"
  When el beatmaker confirma la reserva
  Then el beat pasa a "sold_exclusive"
  And todas las licencias pasan a is_active = false
  And el beat no aparece en el catálogo

Scenario: Reservas pendientes quedan tras venta exclusiva
  Given un beat con 2 reservas: una exclusiva confirmada y una basic pendiente
  When la exclusiva se confirma
  Then la reserva basic sigue en status "pending"
  And el beatmaker ve un aviso "Tenés 1 reserva pendiente para un beat que ya fue vendido como exclusivo"

# --- Presets ---

Scenario: Crear un preset
  Given el beatmaker no tiene presets
  When crea uno con name="Mis precios" y items=[basic=5000, premium=15000]
  Then el preset se guarda
  And como es el único, queda marcado como is_default

Scenario: Aplicar preset a beat existente
  Given un beat publicado con licencia basic a 3000
  And un preset con basic=5000 y premium=15000
  When el beatmaker aplica el preset al beat
  Then las licencias del beat se reemplazan por las del preset
  And el beat ahora tiene basic a 5000 y premium a 15000

# --- Buyer ---

Scenario: Buyer ve licencias en detalle del beat
  Given un beat con basic a 5000 y exclusive a 50000
  When el buyer abre el detalle
  Then ve la lista de licencias con precios
  And la exclusiva tiene badge "Saca el beat del catálogo"

Scenario: Card muestra precio mínimo
  Given un beat con basic=5000, premium=15000, exclusive=50000
  When aparece en el catálogo
  Then la card muestra "Desde $5.000 ARS"
```

## 7. Edge cases

- **Beat sin licencia exclusiva:** el flujo de exclusividad simplemente no aplica. Todo normal.
- **Beatmaker quiere revertir `sold_exclusive`:** no se puede en v1. Si cometió un error, el `platform_admin` puede intervenir manualmente pasando el status a `unpublished` y reactivando licencias. Documentar como excepción operativa.
- **Cambio de precio mientras un buyer tiene el modal abierto:** la reserva usa el `price_snapshot` del momento de creación. El buyer ve el precio que estaba cuando abrió la página. Si cambió, la reserva graba el snapshot con el precio original que vio.
- **Moneda mixta (ARS y USD en el mismo beat):** permitido. Cada licencia tiene su moneda. El frontend muestra la moneda junto al precio.
- **Preset con tipo exclusive:** permitido. El beatmaker puede decidir ofrecer exclusiva por defecto.

## 8. Dependencias

- `POST/PATCH /me/beats/{id}/licenses` (ver `api.md` §5).
- `GET/POST/PATCH /me/license-presets` (ver `api.md` §5).
- `POST /me/license-presets/{id}/apply/{beat_id}` (ver `api.md` §5).
- Entidades `license`, `license_preset` (ver `data-model.md` §2.6, §2.7).
- `04-reserva-beat.md` para el snapshot de precio en la reserva.
- `06-admin-subida-beats.md` para la integración con el wizard de subida.

## 9. Decisiones tomadas

- **3 tipos fijos (`basic`, `premium`, `exclusive`)** — no tipos custom en v1. Simplifica UI y catálogo.
- **Precios libres** — el beatmaker pone lo que quiere. No hay mínimo/máximo.
- **Moneda por licencia** — no por beat. Permite ofrecer precio en ARS y en USD para el mismo beat.
- **Desactivar última licencia despublica** — protege al buyer de ver beats sin opciones de compra.
- **Preset no linkea al beat** — aplicar un preset copia los valores. Cambiar el preset después no cambia beats existentes.

---

*Versión 0.1 — spec alineada con visión v0.2, glosario v0.1, data-model v0.1, api v0.1.*
