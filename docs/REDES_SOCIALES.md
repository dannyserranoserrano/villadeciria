# Redes sociales y grupos de WhatsApp — plan

Cómo aprovechar el **grupo de WhatsApp** (p. ej. «Fotos y Vídeos de Ciria») y las
**redes sociales** (Instagram, Facebook) para dar visibilidad al pueblo, con
la **web como fuente de contenido** y un **agente community manager** que
orqueste la captura, la redacción y la publicación.

> **Decisión (final):** se publica automáticamente en **Facebook** (Página) e
> **Instagram** (cuenta profesional vinculada). **X** y **Threads** se
> **descartaron** (X: su API de publicar es de pago; Threads: configuración de
> token inabordable). En Threads se publica a mano con el redactor. El documento
> mantiene esas opciones por si algún día se retoman.

## Punto de partida (lo que ya tenemos)

- **OpenWA** recibe los mensajes del grupo por webhook → `whatsapp_messages`
  (hoy se guarda el texto y el `media_type`, **los medios no se descargan aún**).
- **Cloudflare R2** + **galería** (categorías/subcategorías) + **moderación IA**
  de visión (Gemini).
- **n8n** (Docker) y **LLM** (Gemini) ya configurados.
- Redes **enlazadas** en la web (solo enlaces, sin integración).

## Restricción clave: las cuentas son personales

Las APIs de Meta **no publican en cuentas personales**:

- **Facebook personal**: la Graph API **no** permite publicar en perfiles
  personales, solo en **Páginas**. Para automatizar hay que crear una **Página**
  de la villa (gratis).
- **Instagram personal**: la *Content Publishing API* exige cuenta **Business o
  Creator** vinculada a una **Página de Facebook**. Con cuenta personal **no se
  puede publicar por API** → solo recordatorio/manual (o convertir a Creator,
  gratis, si se quiere automatizar).
- **X (Twitter)**: su API permite publicar con cualquier cuenta, pero el **plan
  gratuito es muy limitado**; publicar suele requerir **plan de pago**.

> Conclusión: para **automatizar** hace falta **Página de Facebook** y, si se
> quiere Instagram, cuenta **Creator/Business**. Sin eso, la vía es
> **semiautomática** (el sistema prepara imagen + texto y avisa para publicar a
> mano).

## Arquitectura propuesta

```
Grupo WhatsApp ──▶ OpenWA ──▶ media-service (webhook)
                                  │  descarga medio → R2
                                  │  bandeja de aprobación (panel)
                                  ▼
                              Galería web  ◀── fuente de verdad
                                  │
                                  ▼
                        n8n «Community Manager»
                          ├─ redacta texto + hashtags (LLM)
                          ├─ calendario / programación
                          ├─ publica (FB Página · IG Business)
                          ├─ recuerda (IG/FB personales)
                          ├─ avisa al grupo de WhatsApp
                          └─ recoge métricas + informe semanal
```

## Componentes a construir

### A. Captura desde WhatsApp
- **Descargar medios** entrantes (OpenWA `GET /api/sessions/{id}/messages/{chatId}/{messageId}/media`)
  y guardarlos en **R2**.
- **Bandeja de entrada** en el panel («Fotos del grupo»): autor, fecha, grupo,
  miniatura y estado **pendiente / aprobado / rechazado**.
- **Aprobación**: elegir categoría/subcategoría de la galería (o «Eventos
  realizados») y publicar; rechazo con motivo.
- **Deduplicación** (`wa_message_id`) y **límites** de tamaño/duración.

### B. Web / galería
- Publicar lo aprobado, **atribución** («Enviado por…») y **consentimiento** de
  imagen/menores.
- Vídeos: formato, límites y poster.
- **«Foto de la semana»** desde lo enviado por vecinos.

### C. n8n «Community Manager»
- Flujos: ingesta, cola, **calendario**, redacción con LLM, publicación,
  recordatorios, métricas e **informe semanal**.

### D. Conexiones (según se automaticen)
- Token de **Página de Facebook**; cuenta **Instagram Creator/Business**;
  app de **X** (OAuth 2.0).

## Opciones por red

| Red | ¿Cuenta personal? | Para automatizar | Publicar por API | Alternativa sin API |
|---|---|---|---|---|
| **Facebook** | Sí (perfil) | Crear **Página** (gratis) | Sí (Graph API, token de página) | Compartir manual (sharer) |
| **Instagram** | Sí | Convertir a **Creator/Business** + Página FB | Sí (Content Publishing API) | Recordatorio + publicar a mano |
| **X** | Sí | App con OAuth 2.0 | Sí, pero **plan gratuito limitado** | Enlace intent (manual) |
| **WhatsApp** | — | OpenWA (ya) | Sí (ya) | — |
| YouTube/TikTok (opcional) | — | API aparte | Sí | Manual |

## Opciones de orquestación

1. **n8n como community manager (recomendado)**: cron + webhooks + nodo *HTTP
   Request* a las APIs + LLM + Telegram/WhatsApp para avisos. Ya está instalado,
   es visual y fácil de iterar.
2. **Integración directa** en `media-service` (más control, más código).
3. **Herramienta de terceros** (Metricool, Buffer, Later): programación y
   analítica; soportan Facebook/Instagram (Business/Creator) y X; algunas usan
   **recordatorios** para cuentas personales. Coste mensual.

## El «agente community manager» (qué haría)

- **Ingesta**: recoge lo aprobado en la web y/o lo que llega al grupo.
- **Redacción**: genera texto y hashtags adaptados a cada red (Gemini).
- **Calendario**: reparte publicaciones (p. ej. 3/semana) en horas punta. Las
  publicaciones con fecha se **publican solas a su hora** (`notify-events.mjs`,
  cada 2 min; ventana de 24 h por si el servidor estuvo parado).
- **Publicación**: FB Página e IG Business automáticas; **WhatsApp** al grupo
  elegido (OpenWA); IG/FB personales → aviso con imagen + texto listos para pegar.
- **Difusión**: avisa al grupo de WhatsApp cuando se publica algo nuevo.
- **Métricas**: alcance/engagement (si la API lo permite) + **informe semanal**
  por email/Telegram.
- **Moderación**: pasa los medios entrantes por visión IA antes de la revisión
  humana.

## Plan por fases

**Fase 1 — Captura y publicación en la web (sin redes)**
1. Descargar medios del grupo a R2.
2. Bandeja de aprobación en el panel.
3. Publicar en galería + aviso al grupo.

**Fase 2 — Compartir en redes (sin APIs)**
4. Botones «Compartir» (FB `sharer`, X `intent`, WhatsApp) + copiar texto/imagen
   para Instagram.
5. n8n genera el texto sugerido con el LLM.

**Fase 3 — Automatización con APIs (n8n)**
6. Crear **Página de Facebook** + token → auto-publicar.
7. (Opcional) Convertir Instagram a **Creator** → auto-publicar.
8. **X**: valorar coste o dejar enlace manual.
9. Calendario + informe semanal.

**Fase 4 — Avanzado**
10. Feed de Instagram en la web / importar contenido.
11. Métricas y A/B de textos/horas.

## Esquema de datos (borrador)

- `whatsapp_media` — `id, wa_message_id, chat_id, author, media_type, r2_key,
  status, approved_by, approved_at, published_url, created_at`.
- `social_posts` — `id, source_type, source_id, network, caption, status,
  scheduled_at, published_at, external_id, error`.
- `social_accounts` — `network, token (cifrado), expires_at`.

## Métricas de visibilidad

- Alcance/impresiones, engagement, **clics a la web** y seguidores (por red,
  según lo que permita cada API).

## Riesgos y notas

- **Personal ≠ API** (ver restricción arriba): Facebook → Página; Instagram →
  Creator/Business.
- **Tokens**: los de Facebook caducan (~60 días); hay que renovarlos.
- **Coste/ límites** de X.
- **Legal**: consentimiento de imagen/menores, **derecho de retirada**, créditos
  y derechos de autor de lo que envía la gente.
- **WhatsApp no oficial** (riesgo de baneo) — ya asumido.
- **Vídeos**: pesan; vigilar coste de R2 y ancho de banda.

## Costes estimados

- n8n: ya instalado.
- Meta APIs: gratis (con app y cuenta correcta).
- X API: de pago (según plan).
- Terceros (opcional): ~10–30 €/mes.

## Recomendación

Empezar por la **Fase 1** (captura + bandeja de aprobación) y la **Fase 2**
(compartir manual + n8n redactando), que aportan valor sin depender de permisos.
Después, **Fase 3** con una **Página de Facebook** (fácil) y, si interesa,
**Instagram Creator**.
