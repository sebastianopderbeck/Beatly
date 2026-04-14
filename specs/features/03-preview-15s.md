# Feature 03 — Preview de 15 segundos

> Spec del sistema de reproducción de previews. Cubre tanto la **generación server-side** como la **experiencia de reproducción en el frontend**.

---

## 1. Contexto

La preview es el momento de la verdad: si suena bien, el visitor avanza a la reserva. Si no, se va. Por eso esta feature es crítica en dos frentes:

1. **Generación:** la preview debe sonar representativa del beat (no la intro vacía).
2. **Reproducción:** la UX debe ser instantánea, mobile-first, sin interrumpir la navegación.

## 2. User stories

- **US-03.1** Como *visitor*, quiero escuchar 15 segundos representativos del beat desde la card, sin salir del catálogo.
- **US-03.2** Como *visitor*, quiero que la reproducción arranque rápido (< 1s de buffering).
- **US-03.3** Como *visitor*, quiero ver una barra de progreso que me indique cuánto queda.
- **US-03.4** Como *visitor*, quiero poder pausar y reanudar la preview.
- **US-03.5** Como *visitor*, quiero que si doy play a otro beat, el actual se pause automáticamente.
- **US-03.6** Como *beatmaker*, quiero que al subir un beat se genere la preview automáticamente desde el segundo 30.
- **US-03.7** Como *beatmaker*, quiero poder ajustar el punto de inicio de la preview.

## 3. Generación de la preview (backend)

### 3.1 Pipeline

```
Upload master (mp3/wav)
       ↓
Job encolado (async, BullMQ o similar)
       ↓
1. Decodificar con ffmpeg
2. Validar duración ≥ 15s (sino rechazar)
3. Calcular punto de inicio:
   - Default: segundo 30
   - Si duración < 45s: max(0, duration - 15)
   - Si el beatmaker eligió otro punto: usar ese
4. Extraer fragmento [start, start+15]
5. Re-encode a MP3 128kbps mono (tamaño final ~240KB)
6. Subir a storage público (CDN)
7. Actualizar beat.preview_url
       ↓
Preview disponible
```

### 3.2 Formato de salida

- **MP3 128kbps mono** — balance entre calidad y tamaño.
- Duración fija: **15.0 segundos** exactos.
- Sin metadata ID3 innecesaria para reducir peso.
- Nombre: `{beat_id}_preview.mp3`.

### 3.3 Regeneración

Se regenera cuando:
- El beatmaker cambia `preview_start_seconds` desde el panel.
- El admin fuerza una regeneración (edge case de moderación).

No se regenera si el master se reemplaza — para eso hay que subir un beat nuevo.

### 3.4 Protección del master

- La preview es el **único audio público**. El `master_file` nunca se expone.
- La preview se sirve desde una URL pública en CDN sin autenticación (es contenido promocional).
- El master se sirve desde storage privado con URL firmada temporal, solo para entrega post-venta (fuera de v1).

## 4. Reproductor (frontend)

### 4.1 Componente: `PreviewPlayer`

Componente funcional React que encapsula toda la lógica de reproducción.

**Props:**
```
previewUrl: string
title: string          // para aria-label
beatId: string         // para el singleton manager
```

**State interno:**
```
status: 'idle' | 'loading' | 'playing' | 'paused' | 'ended' | 'error'
progress: number       // 0..1
currentTime: number    // 0..15
```

### 4.2 Singleton de reproducción

Un **context global** (`PreviewPlayerContext`) que:
- Mantiene referencia al `Audio` instance activo.
- Expone `play(beatId, url)` y `pause()`.
- Al llamar `play` con un `beatId` distinto al actual, pausa el anterior.
- Esto garantiza que solo un audio suena a la vez (US-03.5).

### 4.3 Apariencia

Integrado en la **beat card** (ver `01-catalogo-beats.md` §4.2):

```
┌─────────────────┐
│                  │
│   [cover img]    │
│                  │
│    ▶ / ⏸ btn    │
│                  │
│ ████░░░░░░░ 0:07│   ← barra de progreso + tiempo restante
└─────────────────┘
```

- Botón play/pause centrado sobre la tapa (overlay con fondo semi-transparente).
- Barra de progreso debajo de la tapa: relleno animado, 15s total.
- Contador regresivo o tiempo actual (`0:07 / 0:15`).
- En estado `idle`: solo se muestra el botón play (sin barra).
- En estado `loading`: spinner en lugar del ícono play.
- En estado `error`: ícono de error con tooltip.

### 4.4 Comportamiento

| Acción | Estado actual | Resultado |
|---|---|---|
| Click play | idle | loading → playing |
| Click pause | playing | paused |
| Click play | paused | playing (resume) |
| Preview termina (15s) | playing | ended → idle (auto-reset) |
| Click play en **otro** beat | playing | pausa actual → loading nuevo → playing nuevo |
| Error de red | loading | error |
| Click retry | error | loading → playing |

### 4.5 Audio API

- Usar `HTMLAudioElement` nativo (no Web Audio API — overkill para playback simple).
- Preload: `none` (no cargar hasta que el visitor haga play).
- Eventos: `loadstart`, `canplay`, `timeupdate`, `ended`, `error`.
- En `timeupdate`: actualizar `progress` y `currentTime`. Si `currentTime >= 15`, forzar `pause()` y reset (por si el archivo tiene microsegundos extra).

## 5. Criterios de aceptación (Gherkin)

```gherkin
Feature: Preview de 15 segundos

# --- Generación ---

Scenario: Preview se genera al subir un beat
  Given un beatmaker sube "trap-darksoul-140.mp3" de 3 minutos
  When el upload se completa
  Then se genera un archivo preview de 15 segundos
  And empieza en el segundo 30 del master
  And se almacena como MP3 128kbps
  And beat.preview_url apunta al archivo generado

Scenario: Beat corto ajusta inicio automáticamente
  Given un master de 25 segundos de duración
  When se genera la preview
  Then preview_start_seconds se ajusta a 10 (25 - 15)
  And la preview dura 15 segundos

Scenario: Beat demasiado corto se rechaza
  Given un master de 10 segundos
  When se intenta subir
  Then la API rechaza con error "master_too_short"

Scenario: Beatmaker ajusta punto de inicio
  Given un beat publicado con preview en segundo 30
  When el beatmaker cambia preview_start_seconds a 60
  Then se regenera la preview comenzando en el segundo 60
  And preview_url se actualiza con el nuevo archivo

# --- Reproducción ---

Scenario: Visitor reproduce preview desde la card
  Given un beat visible en el catálogo
  When el visitor hace click en play
  Then el audio empieza a sonar
  And la barra de progreso se anima de 0 a 15s
  And se muestra el contador de tiempo

Scenario: Preview se detiene a los 15 segundos
  Given una preview sonando
  When llega al segundo 15
  Then se detiene automáticamente
  And la card vuelve a estado idle

Scenario: Solo una preview a la vez
  Given la preview del beat A está sonando (segundo 7)
  When el visitor da play al beat B
  Then la preview de A se pausa
  And la preview de B empieza a sonar desde 0

Scenario: Pausar y reanudar
  Given la preview está en segundo 5
  When el visitor hace click en pause
  Then el audio se pausa en segundo 5
  When el visitor hace click en play
  Then el audio retoma desde segundo 5

Scenario: Error de carga
  Given la preview_url devuelve 404
  When el visitor hace click en play
  Then la card muestra estado error
  And un tooltip "No se pudo reproducir"

Scenario: Reproducción en mobile con datos limitados
  Given el visitor está en 3G
  When da play a una preview
  Then el audio empieza en < 2s (archivo de ~240KB)
```

## 6. Edge cases

- **Múltiples tabs del mismo browser:** cada tab tiene su propio singleton. Pueden sonar dos previews simultáneas en tabs distintas (no controlable desde JS).
- **Browser bloquea autoplay:** no aplica — siempre requiere click del usuario.
- **Preview URL cambia mientras suena (beatmaker la regeneró):** la preview actual termina normal. En la próxima carga se obtiene la nueva URL.
- **Visitor en iOS Safari:** el `Audio` element funciona, pero el primer play puede requerir interacción de usuario (ya cubierto — siempre es click).
- **Visitor sin audio (silencio del dispositivo):** no es controlable. La barra de progreso igual avanza como feedback visual.
- **Scroll infinito carga más beats mientras suena:** la preview actual sigue sonando. Nuevas cards no disparan autoplay.

## 7. Dependencias

- `01-catalogo-beats.md` — integración del componente `PreviewPlayer` en la beat card.
- `06-admin-subida-beats.md` — generación de la preview al subir.
- Backend: ffmpeg disponible en el entorno del job worker.
- Storage + CDN para servir las previews.

## 8. Performance

- Archivo de preview: ~240KB (MP3 128kbps mono, 15s). Carga rápida incluso en 3G.
- CDN con cache immutable (el archivo no cambia; si se regenera, cambia la URL).
- No precargar audios — solo al click. Evita consumo de datos innecesario en mobile.
- `preload="none"` en el `<audio>` element.

## 9. Accesibilidad

- Botón play/pause con `aria-label="Reproducir preview de {title}"` / `aria-label="Pausar preview de {title}"`.
- Barra de progreso con `role="progressbar"`, `aria-valuenow`, `aria-valuemin=0`, `aria-valuemax=15`.
- Control por teclado: `Space` toggle play/pause en card enfocada.
- No depender solo del color para indicar estado — usar íconos distintos (play ▶, pause ⏸, error ⚠).

---

*Versión 0.1 — spec alineada con visión v0.2, glosario v0.1, data-model v0.1, api v0.1.*
