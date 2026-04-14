# ADR-002 — Storage y distribución de audio

> **Estado:** Aceptada
> **Fecha:** 2026-04-13
> **Contexto:** Definir dónde y cómo se almacenan los archivos de audio (masters y previews) y las imágenes (covers), y cómo se sirven al frontend.

---

## 1. Decisión

### 1.1 Proveedor: Cloudflare R2

Usamos **Cloudflare R2** como object storage para todos los archivos estáticos:
- Masters (audio completo, privado).
- Previews (audio 15s, público).
- Covers (imágenes, público).

### 1.2 Estructura de buckets

Un solo bucket con prefijos por tipo:

```
beat-maker-manager/
├── masters/
│   └── {beatmaker_id}/{beat_id}/master.mp3
├── previews/
│   └── {beatmaker_id}/{beat_id}/preview.mp3
├── covers/
│   └── {beatmaker_id}/{beat_id}/cover.webp
├── avatars/
│   └── {beatmaker_id}/avatar.webp
└── uploads/
    └── {upload_id}/original.{ext}       ← temporales pre-procesamiento
```

### 1.3 Visibilidad por tipo de archivo

| Tipo | Acceso | Método de distribución |
|---|---|---|
| `previews/*` | **Público** | Custom domain de R2 (CDN Cloudflare) con cache immutable |
| `covers/*` | **Público** | Custom domain de R2 (CDN Cloudflare) con cache immutable |
| `avatars/*` | **Público** | Custom domain de R2 (CDN Cloudflare) |
| `masters/*` | **Privado** | Solo acceso server-side. Nunca URL pública. |
| `uploads/*` | **Privado, temporal** | Acceso solo durante el procesamiento. GC a las 24hs. |

### 1.4 URLs

- **Públicas** (previews, covers, avatars): `https://cdn.beatmakerapp.com/previews/{beatmaker_id}/{beat_id}/preview.mp3`
- **Masters**: nunca tienen URL pública. En v1, el beatmaker envía el master manualmente al buyer por mail/WhatsApp. En v2 (checkout online), se generará una **URL firmada temporal** (presigned URL, TTL 1 hora) para descarga post-pago.

## 2. Pipeline de archivos

### 2.1 Upload de master

```
[Beatmaker sube MP3/WAV]
       ↓
POST /me/beats/uploads/audio (multipart → backend)
       ↓
1. Validar tipo MIME (audio/mpeg, audio/wav)
2. Validar tamaño ≤ 50 MB
3. Guardar en R2 → uploads/{upload_id}/original.{ext}
4. Parsear nombre de archivo → devolver parsed_filename
5. Encolar job "generate-preview" en BullMQ
       ↓
201 { upload_id, parsed_filename }
```

### 2.2 Job: generate-preview

```
Worker toma job de la queue
       ↓
1. Descargar original desde R2 uploads/
2. ffmpeg: extraer [start, start+15], encode MP3 128kbps mono
3. Subir preview a R2 → previews/{beatmaker_id}/{beat_id}/preview.mp3
4. Actualizar beat.preview_url en DB
5. Si el beat ya está creado, marcar preview como lista
       ↓
Preview disponible vía CDN
```

### 2.3 Creación del beat (POST /me/beats)

```
1. Mover master de uploads/ a masters/{beatmaker_id}/{beat_id}/master.mp3
2. Guardar beat.master_storage_key = "masters/{beatmaker_id}/{beat_id}/master.mp3"
3. Copiar cover de uploads/ a covers/{beatmaker_id}/{beat_id}/cover.webp
4. Guardar beat.cover_url = URL pública de CDN
5. Limpiar uploads/ del upload_id
```

### 2.4 Upload de cover

```
POST /me/beats/uploads/cover (multipart)
       ↓
1. Validar tipo MIME (image/jpeg, image/png, image/webp)
2. Validar tamaño ≤ 5 MB
3. Redimensionar a 800x800 WebP (sharp)
4. Guardar en R2 → uploads/{upload_id}/cover.webp
       ↓
201 { upload_id, url: preview_url_temporal }
```

## 3. Procesamiento de imágenes

Usamos **sharp** (librería de Node) para:
- Redimensionar covers a **800x800** (tamaño base).
- Generar variantes responsive: **400x400** (card) y **200x200** (thumbnail).
- Formato: **WebP** con fallback JPEG para browsers viejos.
- Avatars: **200x200** WebP.

Estructura final:
```
covers/{beatmaker_id}/{beat_id}/
  ├── cover-800.webp
  ├── cover-400.webp
  └── cover-200.webp
```

El frontend usa `<img srcset>` para elegir la variante adecuada.

## 4. Cache

### 4.1 Headers CDN

| Tipo | Cache-Control | Razón |
|---|---|---|
| Previews | `public, max-age=31536000, immutable` | No cambian (si se regeneran, la URL incluye nuevo hash/timestamp) |
| Covers | `public, max-age=31536000, immutable` | Idem |
| Avatars | `public, max-age=86400` (24hs) | Pueden cambiar cuando el beatmaker actualiza su perfil |

### 4.2 Cache invalidation

- Previews y covers: no se invalidan. Si se regeneran, el beat.preview_url y beat.cover_url se actualizan con una nueva key (incluyendo timestamp o version).
- Avatars: TTL de 24hs. Si el beatmaker cambia avatar, se actualiza el path con un timestamp.

## 5. Protección del master

Principio: **el master nunca es accesible desde el frontend.**

Capas de protección:
1. **Storage key privado:** el prefijo `masters/` no tiene binding público en R2.
2. **API nunca expone la key:** `master_storage_key` se filtra de toda respuesta JSON pública.
3. **Sin presigned URLs en v1:** el master se entrega manualmente fuera de la app.
4. **En v2:** presigned URLs con TTL corto (1 hora), loggeadas, y limitadas a 3 descargas por reserva confirmada.

## 6. Limpieza y garbage collection

| Recurso | Regla de limpieza |
|---|---|
| `uploads/` temporales | Cron job diario borra uploads > 24hs sin beat asociado |
| Masters de beats eliminados | Se conservan 90 días (soft delete), después se borran |
| Previews/covers de beats eliminados | Se borran junto con el master |
| Avatars de beatmakers suspendidos | Se conservan (el beatmaker puede volver) |

## 7. Costos estimados (R2 pricing, abril 2026)

| Concepto | Free tier | Después |
|---|---|---|
| Storage | 10 GB/mes | $0.015/GB/mes |
| Operaciones Class A (PUT) | 1M/mes | $4.50/M |
| Operaciones Class B (GET) | 10M/mes | $0.36/M |
| Egress | **Gratis** | **Gratis** |

Estimación para 500 beats publicados, 10K visitas/mes:
- Storage: ~5GB (masters) + 0.5GB (previews) + 0.5GB (covers) = ~6GB → free tier.
- GETs: ~50K/mes → free tier.
- **Costo: $0** hasta escalar significativamente.

## 8. Alternativas descartadas

- **AWS S3:** egress costoso. A 10K visitas con previews, el egress empieza a sumar.
- **Storage local (disco del server):** no escala, no tiene CDN, single point of failure.
- **Supabase Storage:** viable, pero R2 es más flexible y tiene mejor CDN.
- **Firebase Storage:** lock-in, no es compatible S3.

## 9. Consecuencias

- **Positivas:** costo casi cero en MVP, CDN global, API compatible S3 (migración trivial), no hay egress fees.
- **Negativas:** un proveedor más (Cloudflare), necesita configurar custom domain, sharp + ffmpeg necesitan binaries nativos en el server de deploy.

---

*ADR aprobada para MVP v1.*
