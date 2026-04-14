# Feature 08 — Progressive Web App (PWA)

> Spec de la configuración **PWA** del marketplace: instalabilidad, service worker, manifest y estrategia de cache.

---

## 1. Contexto

Los cantantes que buscan beats lo hacen principalmente desde el celular, muchas veces desde links de redes sociales. Una PWA permite:

1. **Instalarse en la home screen** sin pasar por app stores.
2. **Cargar rápido** en visitas recurrentes gracias al cache del shell.
3. **Verse como app nativa** (sin barra de URL, splash screen, theme color).

En v1 **no** ofrecemos offline completo para audios (los previews requieren conexión). Sí cacheamos el shell de la app y las tapas de los beats visitados.

## 2. User stories

- **US-08.1** Como *visitor*, quiero que el browser me sugiera instalar la app cuando la visito desde el celular.
- **US-08.2** Como *visitor*, quiero que la app instalada se abra sin barra de navegación, como una app nativa.
- **US-08.3** Como *visitor*, quiero que la home cargue rápido en visitas recurrentes, gracias al cache.
- **US-08.4** Como *visitor*, quiero ver un indicador si estoy offline, en vez de una página de error genérica.
- **US-08.5** Como *beatmaker*, quiero que mi tienda también sea accesible como PWA (compartir link → instalar).

## 3. Web App Manifest

Archivo: `public/manifest.json`

```json
{
  "name": "Beat Maker Manager",
  "short_name": "Beats",
  "description": "Marketplace de beats. Descubrí, escuchá y reservá.",
  "start_url": "/",
  "display": "standalone",
  "orientation": "portrait",
  "background_color": "#121212",
  "theme_color": "#FF6D00",
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ],
  "screenshots": [
    { "src": "/screenshots/catalog-mobile.png", "sizes": "1080x1920", "type": "image/png", "form_factor": "narrow" }
  ],
  "categories": ["music", "entertainment"]
}
```

**Notas:**
- `theme_color` naranja y `background_color` oscuro — alineado con la estética de producción musical.
- Ícono maskable para Android adaptive icons.
- Screenshots para el "mini-store" que muestra Chrome en el prompt de instalación.
- Valores finales de colores y nombre se confirman en el diseño visual (fuera de scope de esta spec).

## 4. Service Worker

### 4.1 Estrategia general

Usar **Vite PWA plugin** (`vite-plugin-pwa`) con Workbox bajo el capó.

### 4.2 Estrategias de cache por tipo de recurso

| Recurso | Estrategia | TTL / Regla |
|---|---|---|
| Shell (HTML, JS, CSS) | **Precache** (generado por Workbox en build) | Se actualiza en cada deploy |
| Fuentes (Google Fonts, MUI) | **Cache First** | 30 días |
| Íconos MUI / estáticos | **Cache First** | 30 días |
| Tapas de beats (cover_url) | **Stale While Revalidate** | Max 200 entries, 7 días |
| Previews (audio) | **Network Only** | No cachear (consume storage) |
| API calls (catalog, categories) | **Network First** con fallback a cache | Cache 5 min |
| API calls (auth, reservations) | **Network Only** | Nunca cachear (datos sensibles) |

### 4.3 Offline fallback

Si el usuario está offline y accede a una página no cacheada:
- Mostrar `offline.html` (precacheada): logo + mensaje *"Sin conexión. Conectate a internet para explorar beats."* + botón *"Reintentar"*.
- Si el catálogo tiene cache (stale), mostrarlo con un banner *"Mostrando versión guardada — conectate para ver lo último."*

### 4.4 Actualización de la app

- Estrategia: **prompt** (no auto-update silencioso).
- Cuando hay una nueva versión del service worker esperando, mostrar un snackbar: *"Hay una versión nueva disponible"* + botón *"Actualizar"*.
- Al aceptar: `skipWaiting()` + reload.

## 5. Instalación

### 5.1 Prompt nativo del browser

No lo controlamos. Chrome lo muestra automáticamente si se cumplen los criterios (manifest válido, service worker registrado, HTTPS, engagement).

### 5.2 Custom install banner

Un banner propio que se muestra:
- Después de que el visitor escuchó al menos 2 previews (señal de interés).
- Solo si `beforeinstallprompt` fue disparado y no instaló aún.
- Posición: bottom bar, dismissible.
- Texto: *"Instalá Beats en tu celu para acceder más rápido"* + botón *"Instalar"*.
- Si el visitor lo descarta, no volver a mostrarlo en esa sesión. Reaparecer después de 7 días (flag en localStorage).

### 5.3 En iOS (Safari)

Safari no soporta `beforeinstallprompt`. Mostrar instrucciones manuales:
- *"Para instalar: tocá [share icon] y luego 'Agregar a pantalla de inicio'"*.
- Solo mostrar si detectamos iOS + Safari + no está en `standalone`.

## 6. Criterios de aceptación (Gherkin)

```gherkin
Feature: PWA

Scenario: Manifest está presente
  Given la app está deployada
  When se inspecciona /manifest.json
  Then contiene name, short_name, icons, start_url, display=standalone

Scenario: Service worker se registra
  Given un visitor abre la app por primera vez
  When la página termina de cargar
  Then el service worker se registra exitosamente

Scenario: Shell cacheado en segunda visita
  Given un visitor visitó la app previamente
  When vuelve a abrir la app
  Then los archivos JS/CSS cargan desde cache (sin request de red)

Scenario: Catálogo funciona con cache stale
  Given un visitor con catálogo cacheado hace 3 minutos
  When abre la app offline
  Then ve el catálogo cacheado con un banner "Mostrando versión guardada"

Scenario: Offline sin cache muestra fallback
  Given un visitor nuevo sin cache
  When abre la app sin conexión
  Then ve la página offline con mensaje y botón reintentar

Scenario: Preview no funciona offline
  Given un visitor offline con catálogo cacheado
  When intenta dar play a una preview
  Then ve un mensaje "Necesitás conexión para escuchar previews"

Scenario: Prompt de actualización
  Given hay una nueva versión del service worker esperando
  When el visitor abre la app
  Then ve un snackbar "Hay una versión nueva disponible" con botón "Actualizar"

Scenario: Custom install banner tras 2 previews
  Given un visitor que escuchó 2 previews y no instaló la app
  When la tercera preview termina
  Then aparece el banner custom de instalación

Scenario: Banner no reaparece si fue descartado
  Given el visitor descartó el banner de instalación
  When sigue navegando en la misma sesión
  Then el banner no vuelve a aparecer
```

## 7. Edge cases

- **Browser que no soporta service workers:** la app funciona igual, solo sin cache/instalabilidad. No rompe nada.
- **Safari iOS limitaciones:** push notifications no soportadas (no las usamos en v1), pero instalación manual sí funciona.
- **Storage lleno:** Workbox maneja limpieza automática por maxEntries. Si falla, degrada a network-only.
- **Deploy frecuentes:** cada build genera nuevos hashes. El service worker se actualiza automáticamente. El prompt de "Actualizar" evita que el user quede en versión vieja.
- **Múltiples tabs:** solo una tab controla el service worker. Las demás reciben el update al recargar.

## 8. Dependencias

- `vite-plugin-pwa` (Vite plugin).
- Workbox (viene incluido con el plugin).
- HTTPS obligatorio (requisito de service workers).
- Íconos en múltiples tamaños (diseño gráfico — fuera de scope técnico, pero necesarios antes del deploy).

## 9. Performance targets

| Métrica | Objetivo |
|---|---|
| Lighthouse PWA score | ≥ 90 |
| First Contentful Paint (repeat visit, 4G) | < 1.5s |
| Time to Interactive (repeat visit, 4G) | < 3s |
| Shell cache size | < 2 MB |
| Cover cache size (max) | ~10 MB (200 images × ~50KB) |

## 10. Decisiones tomadas

- **No cachear previews de audio** — consume demasiado storage y los previews son contenido de descubrimiento, no de re-consumo.
- **Prompt de update (no silent)** — el usuario decide cuándo actualizar. Evita interrupciones.
- **Custom install banner con trigger de engagement** (2 previews) — no mostrarlo inmediatamente reduce el rechazo.
- **Colores oscuros** para theme/background — alineado con la estética de producción musical.
- **vite-plugin-pwa** en vez de service worker manual — menos código, menos bugs, integración nativa con Vite.

---

*Versión 0.1 — spec alineada con visión v0.2, glosario v0.1.*
