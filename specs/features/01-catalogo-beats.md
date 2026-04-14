# Feature 01 — Catálogo de beats

> Spec de la experiencia pública de **descubrimiento de beats**. Es la puerta de entrada del marketplace y la página a la que apunta el tráfico desde redes sociales.

---

## 1. Contexto

El catálogo es la vidriera del marketplace. Un **visitor** llega desde redes o desde una URL directa y tiene que poder, en pocos segundos:

1. Ver beats con tapa, título, categoría y beatmaker.
2. Filtrar por categoría (y otros filtros básicos).
3. Escuchar la preview de 15s de cualquier beat sin recargar la página.
4. Entrar al detalle de un beat o a la tienda del beatmaker.

Si esto no es fluido en mobile, perdemos la conversión a reserva (ver `04-reserva-beat.md`).

## 2. User stories

- **US-01.1** Como *visitor*, quiero ver un grid de beats con tapa, título, categoría, beatmaker y rango de precios, para escanear el catálogo rápido.
- **US-01.2** Como *visitor*, quiero filtrar por categoría, para ver solo el género que me interesa.
- **US-01.3** Como *visitor*, quiero filtrar por beatmaker, para explorar el catálogo de un productor puntual.
- **US-01.4** Como *visitor*, quiero reproducir la preview de un beat desde la card, para decidir si me interesa sin entrar al detalle.
- **US-01.5** Como *visitor*, quiero ordenar por *más nuevo*, *precio ascendente* y *precio descendente*.
- **US-01.6** Como *visitor*, quiero que solo un beat se reproduzca a la vez, para no escuchar dos previews superpuestas.
- **US-01.7** Como *visitor*, quiero que los filtros se reflejen en la URL, para compartir un link con filtros aplicados.

## 3. Flujo principal

```
[Visitor] → GET /
           ↓
  renderiza catálogo (GET /api/v1/public/catalog)
           ↓
  aplica filtros/orden → URL se actualiza (?category=trap&sort=price_asc)
           ↓
  click play en una card → suena preview
           ↓
  click en título → /beats/{beatmaker_slug}/{beat_slug}  (detalle)
  click en beatmaker → /store/{beatmaker_slug}          (tienda)
```

## 4. Pantallas

### 4.1 Home / Catálogo (`/`)

**Layout:**
- Header con logo, link a *Explorar*, *Para beatmakers*, login.
- Barra de filtros sticky:
  - Chips de categorías (data de `GET /public/categories`).
  - Selector de orden (`newest` | `price_asc` | `price_desc`).
  - (Desktop) filtros adicionales: rango de precio, rango de BPM, beatmaker.
- Grid responsive de **beat cards** (ver 4.2).
- Paginación infinita o paginador (ver decisión F1 más abajo).

### 4.2 Beat card

Componente reutilizable, usado en catálogo y en tienda.

- Tapa cuadrada con botón **play/pause** overlay.
- Título del beat.
- Chip de categoría.
- Link al beatmaker (`display_name`).
- Precio desde (mínimo de sus licencias activas) y moneda.
- BPM si está disponible.
- Indicador visual mientras suena la preview (barra de progreso de 15s).

### 4.3 Estados de la card

| Estado | Apariencia |
|---|---|
| idle | Tapa + ícono play |
| loading | Tapa + spinner sobre botón play |
| playing | Tapa oscurecida + ícono pause + barra de progreso animada |
| paused | Tapa + ícono play + barra de progreso en posición |
| error | Tapa + ícono error + tooltip "No se pudo reproducir" |

## 5. Criterios de aceptación (Gherkin)

```gherkin
Feature: Catálogo público de beats

Scenario: Visitante ve el catálogo por primera vez
  Given no hay filtros aplicados
  When el visitante abre la home
  Then ve un grid con beats en estado "published"
  And los beats están ordenados por "newest" por defecto
  And cada card muestra tapa, título, categoría, beatmaker y precio desde

Scenario: Filtrar por categoría
  Given hay beats publicados en categorías "trap" y "drill"
  When el visitante selecciona el chip "Trap"
  Then el grid muestra solo beats con category.slug = "trap"
  And la URL contiene el query param "?category=trap"

Scenario: Compartir un link con filtros
  Given el visitante tiene la URL "/?category=rkt&sort=price_asc"
  When abre esa URL
  Then los filtros se aplican automáticamente al cargar

Scenario: Reproducir preview desde la card
  Given un beat visible en el grid
  When el visitante hace click en play
  Then la preview suena desde "preview_start_seconds"
  And se detiene automáticamente después de 15 segundos

Scenario: Solo una preview suena a la vez
  Given una preview del beat A está sonando
  When el visitante hace click en play del beat B
  Then la preview de A se pausa
  And la preview de B empieza a sonar

Scenario: Beat exclusivo vendido no aparece
  Given un beat con status "sold_exclusive"
  When el visitante carga el catálogo
  Then ese beat no aparece en el grid

Scenario: No hay resultados
  Given no hay beats que matcheen los filtros
  When el visitante aplica los filtros
  Then se muestra un empty state con "No encontramos beats con esos filtros"
  And un botón "Limpiar filtros"
```

## 6. Edge cases

- **Sin conexión:** mostrar mensaje amigable y botón reintentar. Si la PWA tiene cache del catálogo previo, mostrar esa versión con un banner *"Mostrando versión guardada"*.
- **Audio falla al cargar:** marcar la card en estado `error` sin romper el resto.
- **Catálogo vacío (plataforma sin beats):** empty state con CTA *"Sos beatmaker? Registrate y subí tu primer beat"*.
- **Beat se despublica mientras el visitor lo escucha:** la preview termina normal; al recargar deja de aparecer.
- **Categoría desactivada por admin:** los beats ya publicados en esa categoría quedan visibles, pero el chip desaparece del filtro (decisión conservadora — revisar en v2).

## 7. Dependencias

- `GET /public/catalog` (ver `contracts/api.md` §3).
- `GET /public/categories` (para los chips).
- Endpoint de detalle de beat: `GET /public/beats/{beatmaker_slug}/{beat_slug}`.
- Entidad `beat` con invariante "solo `published` aparece en catálogo" (`data-model.md` §3).

## 8. Performance

- Tapa servida optimizada (ideal: imagen WebP con tamaños responsivos).
- Preview en CDN con cache agresivo (el archivo no cambia nunca).
- `page_size` por defecto: 20. Virtualización solo si superamos las 100 cards visibles (no v1).
- Tiempo objetivo de first contentful paint en mobile 4G: < 2s.

## 9. Accesibilidad

- Botón play/pause con `aria-label` descriptivo ("Reproducir preview de {title}").
- Controles de teclado: `Space` reproduce/pausa la card enfocada.
- Contraste de texto sobre tapas con overlay oscuro.
- Chips de categoría navegables con teclado.

## 10. Decisiones tomadas

- **Paginación (F1):** se resuelve con **scroll infinito** en mobile y **paginador numerado** en desktop (>= 1024px). El endpoint ya devuelve `{ items, page, page_size, total }`, así que soporta ambos.
- **Autoplay:** **desactivado**. El visitor siempre debe hacer click. Esto respeta políticas de autoplay de browsers mobile y evita consumo de datos.
- **Persistencia del estado del reproductor entre páginas:** fuera de v1. Cada navegación resetea el reproductor.

## 11. Cuestiones abiertas

| # | Pregunta | Notas |
|---|----------|-------|
| F1.1 | ¿Mostrar contador de reservas / popularidad en la card? | Riesgo de vanity metrics; postergar a v2. |
| F1.2 | ¿Búsqueda por texto libre (título, beatmaker)? | No está en el MVP original, pero es barato y útil. Evaluar agregar. |

---

*Versión 0.1 — spec alineada con visión v0.2, glosario v0.1, data-model v0.1, api v0.1.*
