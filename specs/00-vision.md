# 00 — Visión del producto

> Documento raíz del proyecto **Beat Maker Manager** (nombre tentativo).
> Fuente de verdad de *por qué* existe la aplicación. Cualquier feature debe poder trazarse hasta acá.

---

## 1. Propósito

Ser un **marketplace de beats** donde **beatmakers** publican su música y **cantantes** la descubren, escuchan previews y la reservan bajo distintas licencias — de forma **sencilla, rápida y eficiente**.

Modelo mental de referencia: *"MercadoLibre de beats"*, con sellers, buyers y un operador de plataforma.

## 2. Usuarios

### 2.1 Beatmaker / Vendedor (seller)

- Se registra en la plataforma, crea su perfil público y sube sus beats.
- Configura licencias y precios por beat.
- Recibe reservas vía mail o WhatsApp y cierra la venta.
- Caso de uso principal: *"subo un beat nuevo y en menos de 1 minuto está publicado en mi tienda."*

### 2.2 Cantante / Comprador (buyer)

- Llega desde redes sociales o desde la home del marketplace.
- Descubre beats por categoría, escucha previews de 15s y reserva.
- Puede reservar sin cuenta (solo contacto). Login opcional para ver su historial de reservas.
- Caso de uso principal: *"busco un trap de 140 bpm, escucho 3 previews, reservo uno por WhatsApp."*

### 2.3 Visitante anónimo

- Explora el catálogo sin registrarse. Puede escuchar previews y reservar dejando solo su contacto.

### 2.4 Administrador de plataforma

- Modera beatmakers y beats (alta/baja, contenido inapropiado).
- Gestiona las categorías globales.
- No sube beats propios.

## 3. Propuesta de valor

Para el **beatmaker**: canal de venta propio dentro de un marketplace que le trae tráfico, sin tener que montar su propia web.

Para el **cantante**: un solo lugar para descubrir beats de múltiples productores, filtrar por categoría y contactar directo.

Para la **plataforma**: red de dos lados — más beatmakers atraen más cantantes y viceversa.

## 4. Alcance del MVP

### ✅ Incluido en v1

- **Registro y login de beatmakers** (email + password o OAuth).
- **Perfil público de beatmaker** (tienda): nombre, foto, bio, links a redes, lista de sus beats.
- **Catálogo global** de beats con tapa, nombre, categoría y vendedor.
- **Filtros**: categoría, vendedor, rango de precio.
- **Preview de 15 segundos** por beat, generada automáticamente al subir.
- **Reserva** de un beat con elección entre **mail** o **WhatsApp**, dirigida al vendedor dueño del beat.
- **Gestión de licencias por beat** (básica / premium / exclusiva) con precios configurables.
- **Panel del beatmaker**: subir beats con parseo automático del nombre de archivo, editar licencias, ver reservas recibidas.
- **Panel de admin de plataforma**: moderar beatmakers, beats y categorías.
- **PWA instalable** en mobile y desktop.

### ❌ Fuera de v1 (posible v2+)

- Checkout con pago online y split de pagos (MercadoPago).
- Comisiones automáticas de la plataforma.
- Sistema de reputación / reseñas del vendedor.
- Mensajería interna buyer ↔ seller (hoy es vía mail/WhatsApp directo).
- Cuentas obligatorias para compradores.
- Notificaciones push.
- Analítica avanzada por vendedor.
- Automatización de tráfico desde redes sociales (marketing, no software).
- Modo offline completo de audios.

## 5. Métricas de éxito

- **Beatmakers activos** (subieron ≥ 1 beat en los últimos 30 días).
- **Beats publicados / mes**.
- **Tiempo para publicar un beat** desde el panel del vendedor: objetivo < 1 minuto.
- **Tasa de preview → reserva**.
- **Reservas por mes** (total y por vendedor).
- **Instalaciones de la PWA**.

## 6. Restricciones técnicas

- Stack: **Node.js** (backend), **React + Vite** (frontend), **PWA**.
- Programación **funcional**.
- UI: **Material UI** + **Material UI Icons**.
- Metodología: **SDD (Specification-Driven Development)** — las specs de `/specs` son la fuente de verdad.

## 7. Referencia visual

Inspiración de experiencia de usuario: `https://palermocodeina-beats.vercel.app/`.
Replicar la sencillez del flujo de descubrir/escuchar/reservar, adaptado al contexto multi-vendedor.

## 8. Decisiones tomadas

> Antes estas estaban como "pendientes". Las resolvemos acá con un default razonable para desbloquear las specs de features. Son reversibles si aparece algo mejor.

| # | Decisión | Resolución |
|---|----------|------------|
| D1 | ¿"Reservar" es contacto manual o checkout online? | **v1: contacto manual** (mail/WhatsApp dirigido al vendedor dueño del beat). v2: checkout online con MercadoPago y split de pagos. |
| D2 | ¿Las licencias son iguales para todos los beats o por beat? | **Por beat**, con un **preset por defecto** que el vendedor puede reutilizar (básica / premium / exclusiva con precios sugeridos). Cada beat puede override. |
| D3 | ¿La licencia exclusiva saca el beat del catálogo? | **Sí**. Al marcarse una reserva exclusiva como **confirmada** por el vendedor, el beat pasa a estado `vendido-exclusivo` y se oculta del catálogo público. |
| D4 | ¿La preview de 15s se genera automática? | **Sí, automática** al subir, tomando los segundos `30..45` del track por defecto (evita intros vacías). El vendedor puede ajustar el punto de inicio. |
| D5 | ¿Convención de nombre de archivo? | Formato sugerido: `{categoria}-{nombre}-{bpm}.mp3` (ej: `trap-darksoul-140.mp3`). El parser intenta matchear esto; si falla, toma todo el nombre como título y deja categoría/bpm vacíos para que el vendedor complete. |
| D6 | ¿Categorías fijas o libres? | **Fijas y curadas por el admin de plataforma** para mantener consistencia. Set inicial sugerido: `trap`, `drill`, `rkt`, `reggaeton`, `boombap`, `rnb`, `pop`, `otros`. Admin puede agregar/editar. |
| D7 | ¿PWA offline completo? | **No**. PWA **instalable** con cache del shell (HTML/CSS/JS) y tapas de álbum. Los audios van en streaming (requieren conexión). |
| D8 | ¿Un admin o varios? | **Múltiples beatmakers** (sellers) + **uno o más admins de plataforma**. Roles: `visitor`, `buyer`, `seller`, `platform_admin`. |

## 9. Riesgos

- **Moderación de contenido**: con múltiples vendedores puede entrar contenido con derechos de autor de terceros. Necesitamos flujo de reporte/baja.
- **Calidad dispareja**: beats de baja calidad afectan la percepción del marketplace. Mitigación v2: sistema de reputación.
- **Almacenamiento de audio**: volumen crece rápido con múltiples sellers. Decidir storage (S3 / R2 / similar) y CDN es clave desde el principio.
- **Protección del audio completo**: el frontend solo debe poder reproducir la preview; el track completo no se expone públicamente.
- **Dependencia de WhatsApp / mail**: sin checkout online, la plataforma no tiene visibilidad de la venta concretada ni forma directa de cobrar comisión en v1.
- **Sobre-ingeniería del MVP**: el modelo marketplace es más complejo que un catálogo single-seller — hay que resistir agregar features que no sean esenciales.

---

*Versión 0.2 — pivot a modelo marketplace multi-seller. Próximo paso: `01-glossary.md` con el lenguaje ubicuo (Beatmaker, Beat, Licencia, Reserva, Categoría, Tienda, Preview, etc.) y luego `contracts/data-model.md` con el primer bosquejo de entidades.*
