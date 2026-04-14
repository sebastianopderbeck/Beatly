# Feature 06 — Subida de beats (panel del beatmaker)

> Spec del flujo **subir un beat nuevo** desde el `seller_dashboard`. Objetivo declarado en la visión: **< 1 minuto desde que arrastra el archivo hasta que está publicado.**

---

## 1. Contexto

Este es el flujo más crítico del lado del vendedor. Si subir un beat es fricción, el beatmaker deja de usar la plataforma y/o acumula beats sin publicar.

La estrategia para llegar al minuto:

1. **Parseo automático del nombre de archivo** → precargar título, categoría y bpm.
2. **Preview autogenerada** (segundos 30..45 por defecto, ajustable).
3. **License preset** → un click aplica las licencias típicas del beatmaker.
4. **Publicar con un solo click** al final.

El flujo está organizado en 3 steps dentro de un wizard, pero el beatmaker puede saltar directamente al último si ya configuró defaults.

## 2. User stories

- **US-06.1** Como *beatmaker*, quiero arrastrar un archivo MP3 y que el sistema extraiga título, categoría y bpm del nombre.
- **US-06.2** Como *beatmaker*, quiero subir la tapa (imagen cuadrada) en el mismo flujo.
- **US-06.3** Como *beatmaker*, quiero que la preview de 15s se genere sola, pero poder ajustar el punto de inicio si suena feo.
- **US-06.4** Como *beatmaker*, quiero aplicar mi license preset con un click.
- **US-06.5** Como *beatmaker*, quiero publicar el beat inmediatamente al terminar, o dejarlo en `draft` para revisar después.
- **US-06.6** Como *beatmaker*, quiero ver un preview auditivo de los 15s generados **antes** de publicar.
- **US-06.7** Como *beatmaker*, quiero que si el parsing falla, el formulario igual me deje completar todo manualmente sin fricción.

## 3. Flujo principal

```
[seller_dashboard → botón "Subir beat"]
       ↓
Step 1: Archivos
  - Drag & drop o file picker del master (mp3/wav)
       ↓ POST /me/beats/uploads/audio (multipart)
       ← { upload_id, parsed_filename: { category_slug?, title?, bpm? } }
  - Drag & drop de la tapa (jpg/png, cuadrada)
       ↓ POST /me/beats/uploads/cover
       ← { upload_id, url }
       ↓
Step 2: Metadatos
  - Formulario precargado con el parse:
    title, category, bpm, preview_start_seconds (default 30)
  - Reproductor de preview (consulta endpoint que streamea los segundos start..start+15
    del master uploaded)
  - Slider para ajustar preview_start_seconds; recarga la preview al soltar.
       ↓
Step 3: Licencias
  - Opciones: "Usar mi preset default" | "Configurar manual"
  - Si preset: lista precargada, editable inline.
  - Si manual: formulario de licencias.
       ↓
  Botones finales: [Guardar como borrador] [Publicar]
       ↓
POST /me/beats  { title, category_id, bpm, cover_upload_id, master_upload_id,
                  preview_start_seconds, licenses[] }
       ← beat creado en status = draft
       ↓ si apretó "Publicar":
POST /me/beats/{id}/publish
       ← beat en status = published
       ↓
Redirect a /me/beats con toast "Beat publicado ✓"
```

## 4. Parser de nombre de archivo

### 4.1 Convención sugerida

```
{category}-{name}-{bpm}.{ext}
```

Ejemplos:
- `trap-darksoul-140.mp3` → `{ category_slug: "trap", title: "Darksoul", bpm: 140 }`
- `drill-uk_vibes-145.wav` → `{ category_slug: "drill", title: "Uk Vibes", bpm: 145 }` (underscore → espacio)
- `rkt-fiesta.mp3` → `{ category_slug: "rkt", title: "Fiesta", bpm: null }`
- `Mi Beat Final.mp3` → `{ category_slug: null, title: "Mi Beat Final", bpm: null }` *(no matchea, fallback)*

### 4.2 Algoritmo

```
1. Quitar extensión.
2. Separar por "-".
3. Si tiene 3 partes: [category, name, bpm].
4. Si tiene 2 partes: si la primera matchea un category.slug, usarla como categoría; si no, todo es title.
5. Si tiene 1 parte: todo es title.
6. Validar que category_slug exista en DB y is_active = true. Si no, dejar vacío.
7. Validar bpm numérico entre 40 y 220. Si no, dejar vacío.
8. Normalizar title: reemplazar `_` por espacio, capitalizar primera letra de cada palabra.
```

### 4.3 Fallback

Si el parse no matchea, **no es un error** — el formulario se abre con los campos vacíos y el beatmaker completa manualmente. El parser es una ayuda, no un requisito.

## 5. Generación de preview

### 5.1 Estrategia

- **Async con polling** (ver A3 en `api.md`). Al subir el master, el backend encola un job que:
  1. Decodifica el archivo.
  2. Extrae el fragmento `[preview_start_seconds, preview_start_seconds + 15]`.
  3. Re-encode a MP3 128kbps.
  4. Sube a storage público y actualiza `preview_url`.
- Mientras el job corre, el wizard muestra un spinner en el reproductor de preview.
- Polling cada 2s sobre `GET /me/beats/uploads/{upload_id}/status`.

### 5.2 Ajuste del punto de inicio

- Slider de 0 a `master_duration - 15`.
- Al soltar el slider, se dispara una nueva generación (cancelando la anterior).
- Para performance, el primer render usa los bytes del master en el cliente (Web Audio API) sin regenerar server-side — el server regenera solo si cambia al guardar.

### 5.3 Limitaciones

- Si el master dura menos de 15 segundos, se rechaza el upload con mensaje *"El beat debe durar al menos 15 segundos"*.
- Si el master dura menos de `preview_start_seconds + 15`, se ajusta automáticamente a `max(0, duration - 15)`.

## 6. Pantallas

### 6.1 Drop zone (Step 1)

- Área grande con ícono + *"Arrastrá tu beat acá o hacé click para buscarlo"*.
- Formatos aceptados: `.mp3`, `.wav`.
- Tamaño máximo: 50 MB (ver decisión F6.1).
- Tras soltar: progress bar de upload + chip con el nombre del archivo.
- Abajo: drop zone para la tapa (más chica, cuadrada).

### 6.2 Formulario de metadatos (Step 2)

- Campos: Título (input), Categoría (select con datos de `/public/categories`), BPM (number, opcional).
- Reproductor de preview con waveform visual y slider de `preview_start_seconds`.
- Indicador *"Preview generada ✓"* o *"Generando..."*.

### 6.3 Sección de licencias (Step 3)

- Toggle: *Usar mi preset default* / *Configurar manual*.
- Si preset: tabla de filas `type | precio | moneda | activa`. Edición inline.
- Si manual: botón *+ Agregar licencia* que agrega una fila vacía con selector de `type`.
- Regla visual: el tipo `exclusive` se muestra con badge *"Saca el beat del catálogo al venderse"*.

### 6.4 Footer del wizard

Siempre visible:
- `[← Anterior]` `[Guardar como borrador]` `[Publicar →]`
- El botón *Publicar* solo se habilita cuando: cover + master + título + categoría + ≥ 1 licencia activa.

## 7. Criterios de aceptación (Gherkin)

```gherkin
Feature: Subida de beat

Scenario: Subida rápida con parser exitoso
  Given un beatmaker autenticado con license_preset default configurado
  When sube el archivo "trap-darksoul-140.mp3"
  Then el formulario de Step 2 se precarga con:
    | title    | Darksoul |
    | category | trap     |
    | bpm      | 140      |
  And el beatmaker ve la preview generada

Scenario: Parser no matchea
  Given el archivo "Mi Beat Final.mp3"
  When lo sube
  Then el formulario se abre con title = "Mi Beat Final" y resto vacío
  And no se muestra error

Scenario: Aplicar preset default
  Given el beatmaker tiene un license_preset marcado is_default = true
  When llega al Step 3
  Then las licencias del preset aparecen precargadas

Scenario: Publicar sin licencias falla
  Given un beat en draft sin licencias activas
  When el beatmaker intenta publicar
  Then la API responde 422 con error "beat_not_publishable"
  And el frontend destaca la sección de licencias

Scenario: Ajustar punto de inicio de preview
  Given el master dura 200 segundos
  When el beatmaker mueve el slider a segundo 60
  Then se regenera la preview con preview_start_seconds = 60
  And el reproductor suena desde el segundo 60

Scenario: Archivo muy corto
  Given un archivo de 10 segundos
  When se sube
  Then la API responde 422 con "master_too_short"
  And el beatmaker ve "El beat debe durar al menos 15 segundos"

Scenario: Guardar como borrador
  Given el beatmaker completó los 3 steps
  When hace click en "Guardar como borrador"
  Then el beat se crea con status = "draft"
  And aparece en /me/beats con un badge "Borrador"

Scenario: Publicar inmediatamente
  Given el beatmaker completó los 3 steps con licencia basic a 5000 ARS
  When hace click en "Publicar"
  Then el beat queda en status = "published"
  And aparece en el catálogo público
```

## 8. Edge cases

- **Upload interrumpido:** el frontend permite reintentar sin volver a elegir el archivo (resume si el provider lo soporta; sino, re-upload).
- **Job de preview falla:** mostrar mensaje *"No se pudo generar la preview. Reintentar"*. Sin preview, no se puede publicar.
- **Tapa no cuadrada:** mostrar warning pero aceptar; la UI hace `object-fit: cover`. Alternativa: cropper in-browser (postergar a v1.1).
- **El beatmaker cierra el wizard a mitad de camino:** se pierden los metadatos (los uploads quedan huérfanos — GC los limpia a las 24hs).
- **Mismo título repetido del mismo beatmaker:** el `slug` se genera con sufijo `-2`, `-3` para evitar colisión.
- **Categoría desactivada por admin entre el parse y la confirmación:** el select no la muestra, el beatmaker debe elegir otra.

## 9. Dependencias

- Endpoints: `/me/beats/uploads/audio`, `/me/beats/uploads/cover`, `/me/beats`, `/me/beats/{id}/publish`, `/me/license-presets`, `/public/categories`.
- Queue para jobs de generación de preview (decidir en ADR — podría ser BullMQ + Redis).
- Storage de archivos (ADR pendiente: S3/R2).

## 10. Performance

- Objetivo explícito: **< 60s desde drag hasta `published`** para un archivo de 30MB con preset default.
- Preview debería estar lista en < 10s tras el upload del master.
- El upload corre en paralelo al avance por los steps — cuando el beatmaker llega al Step 3, el master ya debería estar subido.

## 11. Decisiones tomadas

- **Wizard de 3 steps** (archivos → metadatos → licencias) — balance entre una pantalla única (abrumadora) y N pantallas (lento).
- **Publicación no es automática** — siempre hay un click de confirmación al final.
- **Preset default es opcional** — si el beatmaker no tiene uno, el Step 3 arranca en modo manual.
- **Parser es best-effort** — jamás bloquea la subida.
- **Preview async con polling** — mejor UX que esperar sincrónico.

## 12. Cuestiones abiertas

| # | Pregunta | Notas |
|---|----------|-------|
| F6.1 | ¿Tamaño máximo de master? | Tentativo: 50 MB. Un WAV puede ser más grande; evaluar. |
| F6.2 | ¿Aceptar solo MP3 o también WAV/FLAC? | Recomendación v1: **MP3 + WAV**. Server convierte a MP3 para preview. |
| F6.3 | ¿Cropper de imagen para la tapa? | Postergar a v1.1. |
| F6.4 | ¿Subida masiva (N beats de una)? | No v1. Interesante para v2. |

---

*Versión 0.1 — spec alineada con visión v0.2, glosario v0.1, data-model v0.1, api v0.1.*
