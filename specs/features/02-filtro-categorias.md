# Feature 02 — Filtro por categoría

> Spec del sistema de filtrado en el catálogo público. Complementa `01-catalogo-beats.md` enfocándose en la interacción de filtros.

---

## 1. Contexto

El catálogo puede crecer a cientos o miles de beats de múltiples beatmakers. Sin filtros, la experiencia de descubrimiento se degrada rápido. La categoría es el filtro primario porque es la forma natural en la que un cantante busca: *"quiero un trap"*, *"quiero un drill"*.

Los filtros adicionales (beatmaker, precio, bpm) existen como complemento, pero la categoría es el único que tiene **UI de primer nivel** (chips visibles sin expandir nada).

## 2. User stories

- **US-02.1** Como *visitor*, quiero ver las categorías disponibles como chips horizontales, para filtrar con un tap.
- **US-02.2** Como *visitor*, quiero poder seleccionar múltiples categorías a la vez, para ver "trap + drill" juntos.
- **US-02.3** Como *visitor*, quiero un chip "Todos" que limpie la selección, para volver al catálogo completo.
- **US-02.4** Como *visitor*, quiero que las categorías se carguen dinámicamente desde la API, para que reflejen las activas.
- **US-02.5** Como *visitor*, quiero filtros secundarios (beatmaker, rango de precio, rango de bpm) accesibles desde un botón "Filtros", para refinar sin ensuciar la UI principal.
- **US-02.6** Como *visitor*, quiero que la combinación de filtros se refleje en la URL para compartirla.
- **US-02.7** Como *visitor*, quiero que al abrir un link con filtros, estos se apliquen automáticamente.

## 3. Componentes de UI

### 3.1 Barra de chips de categoría

- Horizontal, scrolleable en mobile (swipe).
- Primer chip: *"Todos"* (siempre visible, no viene de la API).
- Resto: un chip por cada categoría activa (`GET /public/categories`).
- Multiselección: cada chip actúa como toggle. Pueden estar activos N chips a la vez.
- Si ningún chip está seleccionado (o se selecciona "Todos"), se muestran todos los beats.
- Posición: sticky debajo del header, siempre visible al scrollear.

### 3.2 Panel de filtros secundarios

- Accesible vía botón ícono (filtro/funnel) al final de la barra de chips.
- Mobile: drawer bottom-sheet.
- Desktop: dropdown panel debajo de la barra.
- Contenido:
  - **Beatmaker:** autocomplete con búsqueda por `display_name`.
  - **Precio:** rango min–max (inputs numéricos o slider dual).
  - **BPM:** rango min–max (inputs numéricos o slider dual).
- Botones: *Aplicar* | *Limpiar*.
- Al aplicar se cierra el panel y se actualiza la URL + catálogo.

### 3.3 Indicador de filtros activos

- Badge numérico en el botón de filtros secundarios: muestra cuántos filtros están activos.
- Debajo de la barra de chips: lista de "pills" removibles con cada filtro activo (ej: *"Precio: $5000–$15000 ×"*, *"BPM: 130–150 ×"*).
- Click en la × de una pill la remueve.

## 4. URL query params

| Param | Tipo | Ejemplo |
|---|---|---|
| `category` | comma-separated slugs | `?category=trap,drill` |
| `beatmaker` | slug | `&beatmaker=juanbeats` |
| `min_price` | number | `&min_price=5000` |
| `max_price` | number | `&max_price=20000` |
| `bpm_min` | number | `&bpm_min=120` |
| `bpm_max` | number | `&bpm_max=160` |
| `sort` | enum | `&sort=newest` |
| `page` | number | `&page=2` |

El frontend sincroniza estos params bidireccionalmente: cambio en UI → actualiza URL; URL al cargar → aplica filtros.

## 5. Criterios de aceptación (Gherkin)

```gherkin
Feature: Filtro por categoría

Scenario: Chips disponibles al cargar
  Given hay 3 categorías activas: "trap", "drill", "rkt"
  When el visitor abre el catálogo
  Then ve 4 chips: "Todos", "Trap", "Drill", "RKT"
  And "Todos" está activo por defecto

Scenario: Filtrar por una categoría
  When el visitor toca "Trap"
  Then "Todos" se deselecciona
  And el grid muestra solo beats con category = "trap"
  And la URL contiene "?category=trap"

Scenario: Multiselección de categorías
  Given "Trap" está activo
  When el visitor toca "Drill"
  Then ambos chips están activos
  And el grid muestra beats de "trap" y "drill"
  And la URL contiene "?category=trap,drill"

Scenario: Deseleccionar última categoría vuelve a Todos
  Given solo "Trap" está activo
  When el visitor toca "Trap"
  Then "Todos" se activa automáticamente
  And se muestran todos los beats
  And la URL no contiene "category"

Scenario: Seleccionar Todos limpia categorías
  Given "Trap" y "Drill" están activos
  When el visitor toca "Todos"
  Then solo "Todos" queda activo
  And se muestran todos los beats

Scenario: Combinar categoría con filtros secundarios
  Given "Trap" activo y precio min 5000 aplicado
  When la API recibe la request
  Then filtra por category=trap AND min_price=5000

Scenario: URL con filtros precarga la selección
  Given la URL es "/?category=drill,rkt&bpm_min=130"
  When el visitor abre esa URL
  Then los chips "Drill" y "RKT" están activos
  And el filtro secundario BPM min muestra 130

Scenario: Categoría desactivada por admin
  Given el admin desactivó la categoría "boombap"
  When el visitor carga el catálogo
  Then "Boombap" no aparece entre los chips

Scenario: No hay beats para los filtros
  Given "RKT" activo pero no hay beats de RKT
  When se carga el catálogo
  Then se muestra empty state "No encontramos beats con esos filtros"
  And un botón "Limpiar filtros"
```

## 6. Edge cases

- **Categoría en URL que no existe o está inactiva:** se ignora silenciosamente y se muestra "Todos".
- **Muchas categorías (overflow):** la barra hace scroll horizontal. El chip "Todos" queda siempre visible (fixed al inicio).
- **Filtros contradictorios** (ej: min_price > max_price): el frontend no permite esto (deshabilita *Aplicar*).
- **Cambiar filtros mientras carga un request anterior:** cancela el request previo (AbortController) y lanza el nuevo.
- **Beatmaker slug en filtro no existe:** se ignora, catálogo muestra todo.

## 7. Dependencias

- `GET /public/catalog` con query params (ver `api.md` §3).
- `GET /public/categories` para los chips.
- `01-catalogo-beats.md` para la integración con el grid y la paginación.

## 8. Performance

- Categorías cacheadas en el frontend (cambian muy poco). Invalidar con `stale-while-revalidate`.
- Debounce en filtros secundarios: 300ms tras última interacción antes de disparar request.
- Request cancelable con AbortController.

## 9. Accesibilidad

- Chips con `role="checkbox"` y `aria-checked`.
- Filtros secundarios con `aria-expanded` en el botón trigger.
- Sliders con `aria-valuemin`, `aria-valuemax`, `aria-valuenow`.
- Navegación por teclado: `Tab` entre chips, `Space` para toggle.

---

*Versión 0.1 — spec alineada con visión v0.2, glosario v0.1, data-model v0.1, api v0.1.*
