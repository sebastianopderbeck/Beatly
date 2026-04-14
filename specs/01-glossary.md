# 01 — Glosario / Lenguaje ubicuo

> Vocabulario oficial del proyecto. **Toda spec, código, UI, base de datos y API debe usar estos términos tal cual aparecen acá.** Si un término no está definido, primero se agrega acá y luego se usa.
>
> Regla: un concepto = un nombre. Si aparece un sinónimo en alguna conversación (ej: "canción" por "beat"), se reemplaza por el término oficial.

---

## Actores

### Beatmaker *(también: Vendedor, Seller)*
Persona registrada que produce beats y los publica en la plataforma. Tiene una **Tienda** pública y un **Panel del Beatmaker** privado.
Término oficial en código y UI: **`beatmaker`** (singular) / **`beatmakers`** (plural).

### Cantante *(también: Comprador, Buyer)*
Persona que busca beats para grabar sobre ellos. Puede navegar y reservar sin cuenta; puede crear cuenta para ver su historial de reservas.
Término oficial: **`buyer`**.

### Visitante
Usuario anónimo sin sesión. Puede ver el catálogo, escuchar previews y reservar dejando solo su contacto.
Término oficial: **`visitor`**.

### Admin de plataforma
Operador de la plataforma. Modera beatmakers, beats y categorías. No sube beats propios.
Término oficial: **`platform_admin`**.

---

## Dominio central

### Beat
Unidad principal del catálogo. Es una pista musical producida por un **beatmaker**, asociada a una **categoría**, con una **tapa**, una **preview**, un **archivo original** y una o más **licencias** disponibles.
Un beat pertenece siempre a un único beatmaker.
Término oficial: **`beat`**.

### Tapa *(cover)*
Imagen cuadrada que representa visualmente al beat en el catálogo. Se sube junto con el beat.
Término oficial: **`cover`**.

### Preview
Fragmento público de **15 segundos** del beat, reproducible desde el catálogo. Se genera automáticamente al subir el beat (por defecto segundos 30–45 del track original). Es el único audio expuesto públicamente.
Término oficial: **`preview`**.

### Archivo original *(master)*
Audio completo del beat, almacenado de forma privada. Nunca se expone públicamente; solo se entrega al buyer tras una reserva confirmada, fuera de la app (mail/WhatsApp).
Término oficial: **`master_file`**.

### Categoría
Etiqueta de género musical que agrupa beats (ej: `trap`, `drill`, `rkt`). Set cerrado, curado por el **platform_admin**. Un beat pertenece a **una** categoría.
Término oficial: **`category`**.

### Tienda *(del beatmaker)*
Perfil público del beatmaker. Muestra su nombre, foto, bio, links a redes y sus beats activos.
Término oficial: **`store`**.

---

## Licenciamiento

### Licencia
Condición bajo la cual un buyer adquiere el derecho a usar un beat. Cada beat define su propio conjunto de licencias disponibles con su precio.
Término oficial: **`license`**.

### Tipo de licencia
Categorización del alcance de derechos. Set inicial:

| Tipo | Código | Alcance | Exclusividad |
|------|--------|---------|--------------|
| Básica | `basic` | Uso no comercial, stream limitado. | No |
| Premium | `premium` | Uso comercial, stream ilimitado, stems opcionales. | No |
| Exclusiva | `exclusive` | Derechos exclusivos: el beat sale del catálogo al confirmarse. | **Sí** |

Término oficial: **`license_type`**.

### Preset de licencias
Conjunto por defecto de licencias (tipos + precios sugeridos) que el beatmaker aplica rápido al subir un beat. Editable por beat.
Término oficial: **`license_preset`**.

### Exclusividad
Atributo de la licencia `exclusive`. Cuando una reserva con licencia exclusiva se marca como **confirmada**, el beat pasa a estado `sold_exclusive` y se oculta del catálogo.
Término oficial: **`exclusive`** (flag en la licencia).

---

## Transacción

### Reserva
Intención de compra de un beat bajo una licencia específica, iniciada por un buyer/visitor. No es una venta cerrada — es el disparador del contacto con el beatmaker por **mail** o **WhatsApp**.
Una reserva queda registrada en el sistema con estado inicial `pending`.
Término oficial: **`reservation`**.

### Canal de contacto
Medio elegido por el buyer para que el beatmaker lo contacte. Valores: `email` o `whatsapp`.
Término oficial: **`contact_channel`**.

### Estado de reserva
Ciclo de vida de una reserva:

| Estado | Significado | Quién lo cambia |
|--------|-------------|-----------------|
| `pending` | Creada por el buyer, pendiente de contacto. | Sistema (al crearse) |
| `contacted` | El beatmaker marcó que ya contactó al buyer. | beatmaker |
| `confirmed` | Venta cerrada. Si era `exclusive`, el beat pasa a `sold_exclusive`. | beatmaker |
| `cancelled` | Cancelada por cualquier motivo (no interesó, buyer no respondió, etc.). | beatmaker |

Término oficial: **`reservation_status`**.

---

## Ciclo de vida del beat

### Estado del beat

| Estado | Significado |
|--------|-------------|
| `draft` | Subido, todavía no publicado. Editable por el beatmaker. |
| `published` | Visible en el catálogo público. |
| `sold_exclusive` | Vendido bajo licencia exclusiva. Oculto del catálogo. |
| `unpublished` | Despublicado por el beatmaker o por moderación. Oculto del catálogo. |

Término oficial: **`beat_status`**.

---

## Subida y parseo

### Parser de nombre de archivo
Módulo del panel del beatmaker que, al subir un archivo, intenta extraer **categoría**, **nombre** y **bpm** del nombre del archivo siguiendo la convención `{category}-{name}-{bpm}.mp3`. Si no matchea, usa el nombre completo como título y deja categoría/bpm vacíos para que el beatmaker complete.
Término oficial: **`filename_parser`**.

### BPM
Tempo del beat en beats-per-minute. Numérico opcional.
Término oficial: **`bpm`**.

---

## Plataforma

### Catálogo
Listado público de beats en estado `published`, agregando beats de todos los beatmakers.
Término oficial: **`catalog`**.

### Panel del beatmaker
Área privada del beatmaker para gestionar su tienda, sus beats, licencias y reservas recibidas.
Término oficial: **`seller_dashboard`**.

### Panel de admin
Área privada del `platform_admin` para moderar beatmakers, beats y categorías.
Término oficial: **`admin_dashboard`**.

### Red social *(link de)*
URL pública que el beatmaker expone en su tienda (Instagram, TikTok, YouTube, etc.). Solo se almacenan URLs; la plataforma no integra APIs de redes.
Término oficial: **`social_link`**.

---

## Términos descartados / a no usar

Para evitar ambigüedad, los siguientes términos **no se usan** en el proyecto:

- ❌ *Canción / track / tema* → usar **beat**.
- ❌ *Artista / productor / músico* → usar **beatmaker**.
- ❌ *Cliente / usuario* (a secas) → usar **buyer**, **visitor** o **beatmaker** según corresponda.
- ❌ *Compra / venta / orden* (en v1) → usar **reservation**. Se reintroducirán cuando haya checkout online.
- ❌ *Demo / sample* → usar **preview**.
- ❌ *Género* → usar **category**.
- ❌ *Tag / etiqueta* → no existen en v1. Si aparece la necesidad, se agrega como término nuevo.

---

*Versión 0.1 — vocabulario inicial alineado con el modelo marketplace de la visión v0.2. Próximo paso: `contracts/data-model.md` con el bosquejo de entidades y relaciones, usando este vocabulario.*
