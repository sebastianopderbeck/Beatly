# Feature 07 — Links a redes sociales

> Spec de la gestión y visualización de **links a redes sociales** del beatmaker en su tienda pública.

---

## 1. Contexto

Las redes sociales son el canal principal por el que los beatmakers atraen tráfico a su tienda en el marketplace. La app debe mostrar los links de forma prominente en la tienda del beatmaker para facilitar el loop inverso (marketplace → redes → más tráfico).

Es una feature simple pero importante para la identidad del vendedor.

## 2. User stories

- **US-07.1** Como *beatmaker*, quiero agregar links a mis redes sociales desde mi panel, para que aparezcan en mi tienda.
- **US-07.2** Como *beatmaker*, quiero poder agregar Instagram, TikTok, YouTube, Spotify, Twitter y una URL custom.
- **US-07.3** Como *visitor*, quiero ver los íconos de redes del beatmaker en su tienda, para seguirlo.
- **US-07.4** Como *visitor*, quiero que los links abran en una nueva pestaña.

## 3. Plataformas soportadas

| Plataforma | Código | Ícono (MUI) | Placeholder URL |
|---|---|---|---|
| Instagram | `instagram` | Instagram icon | `https://instagram.com/...` |
| TikTok | `tiktok` | MusicNote icon (MUI no tiene TikTok nativo) | `https://tiktok.com/@...` |
| YouTube | `youtube` | YouTube icon | `https://youtube.com/...` |
| Spotify | `spotify` | MusicNote icon variant | `https://open.spotify.com/artist/...` |
| Twitter / X | `twitter` | Twitter icon | `https://x.com/...` |
| Otra | `other` | Link icon | cualquier URL |

Para `other`, el beatmaker define un `label` custom (ej: "SoundCloud", "Bandcamp").

## 4. Configuración (panel del beatmaker)

### 4.1 UI en `PATCH /me/profile`

Sección dentro de "Editar perfil":

```
Redes sociales
  ┌──────────────────────────────────────────┐
  │ [Instagram icon] https://instagram.com/juanbeats   [✕] │
  │ [TikTok icon]    https://tiktok.com/@juanbeats     [✕] │
  │ [+ Agregar red social]                              │
  └──────────────────────────────────────────┘
```

- Botón "+ Agregar red social" → selector de plataforma + input de URL.
- Validación: URL debe empezar con `https://`.
- Máximo: 6 links (uno por plataforma nativa + N "other" hasta el total).
- Reordenables con drag & drop (el orden se respeta en la tienda).

### 4.2 Auto-detección de plataforma

Al pegar una URL, el frontend intenta detectar la plataforma automáticamente:
- `instagram.com` → `instagram`
- `tiktok.com` → `tiktok`
- `youtube.com` o `youtu.be` → `youtube`
- `open.spotify.com` → `spotify`
- `x.com` o `twitter.com` → `twitter`
- Otro → `other` (pide `label`)

## 5. Visualización (tienda pública)

### 5.1 En la tienda del beatmaker (`/store/{slug}`)

Fila de íconos debajo del nombre y bio del beatmaker:

```
Juan Beats
"Productor de trap y drill desde Buenos Aires"

[Instagram] [TikTok] [YouTube] [Spotify]
```

- Íconos con tooltip (nombre de la plataforma).
- Click → abre URL en `target="_blank"` con `rel="noopener noreferrer"`.
- Orden: el que definió el beatmaker al configurar.

### 5.2 En la card del catálogo

**No se muestran** en la card — demasiado ruido. Solo en la tienda.

### 5.3 En el detalle del beat

Opcionalmente, una línea debajo del nombre del beatmaker: *"Seguí a Juan Beats"* + íconos. Decisión de diseño: incluir si no satura la UI.

## 6. Criterios de aceptación (Gherkin)

```gherkin
Feature: Links a redes sociales

Scenario: Agregar link de Instagram
  Given un beatmaker en su panel de edición de perfil
  When pega "https://instagram.com/juanbeats"
  Then el sistema detecta plataforma "instagram"
  And el link se guarda con platform="instagram" y url="https://instagram.com/juanbeats"

Scenario: Agregar link custom
  Given un beatmaker agrega una URL "https://soundcloud.com/juanbeats"
  When el sistema no detecta la plataforma
  Then pide un label al beatmaker
  And el beatmaker escribe "SoundCloud"
  And se guarda con platform="other" y label="SoundCloud"

Scenario: Visitor ve íconos en la tienda
  Given un beatmaker con links a instagram y youtube
  When un visitor abre la tienda
  Then ve los íconos de Instagram y YouTube debajo de la bio
  And cada ícono linea a la URL configurada

Scenario: Links abren en nueva pestaña
  Given un ícono de red social visible
  When el visitor hace click
  Then la URL se abre en target="_blank"

Scenario: Máximo de links
  Given un beatmaker con 6 links configurados
  When intenta agregar un séptimo
  Then el botón "+ Agregar" está deshabilitado
  And un tooltip dice "Máximo 6 redes sociales"

Scenario: URL inválida
  Given el beatmaker ingresa "no es una url"
  When intenta guardar
  Then el campo muestra error "Ingresá una URL válida que empiece con https://"

Scenario: Auto-detección de plataforma
  Given el beatmaker pega "https://tiktok.com/@juanbeats"
  When el frontend parsea la URL
  Then el selector de plataforma se setea automáticamente a "tiktok"
```

## 7. Edge cases

- **Beatmaker sin redes:** la sección no se muestra en la tienda (no mostrar vacía).
- **URL cambia de dominio (ej: twitter.com → x.com):** el auto-detector reconoce ambos.
- **Plataforma custom duplicada:** permitido (ej: dos links "other" con labels distintos).
- **Plataforma nativa duplicada:** no permitido. Si ya tiene `instagram`, no puede agregar otro `instagram`.
- **Link roto (la URL dejó de existir):** no validamos que el destino esté vivo. Responsabilidad del beatmaker.

## 8. Dependencias

- `PATCH /me/profile` con campo `social_links` (ver `api.md` §5).
- Value object `social_link` (ver `data-model.md` §2.2).
- `GET /public/stores/{slug}` devuelve `social_links` como parte del perfil.
- Íconos de Material UI Icons.

## 9. Decisiones tomadas

- **Máximo 6 links** — evita clutter.
- **Auto-detección de plataforma** — reduce fricción.
- **No mostrar en la card del catálogo** — prioridad es el beat, no las redes.
- **No tracking de clicks a redes** en v1 — métricas de UTM y analytics son v2.

---

*Versión 0.1 — spec alineada con visión v0.2, glosario v0.1, data-model v0.1, api v0.1.*
