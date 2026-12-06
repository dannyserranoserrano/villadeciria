# Roadmap y pendientes

Estado de lo implementado y lo que queda. `[x]` hecho, `[ ]` pendiente.

## Hecho

- [x] Proyecto Vite unificado (web + AppKedamos, layout compartido).
- [x] Contenido a Supabase + imágenes a Cloudflare R2 (WebP).
- [x] UI de la web en React (hero, destacados, galería, mapa 360°, info,
      servicios, actividades, comunidad, legal).
- [x] Autenticación (email, Google/GitHub, enlace mágico, recuperación).
- [x] Gating por login (eventos + modales).
- [x] Responsive móvil.
- [x] Avisos por email (automáticos + manuales, con preferencias).
- [x] Galería: categorías/subcategorías editables, vídeos por URL, "Eventos
      realizados", agrupación por subcategoría.
- [x] Fotos antiguas importadas (12 temáticas/peñas).
- [x] Comunidad (grupos WhatsApp).
- [x] Moderación: reportes + borrado admin + consentimiento de menores.
- [x] Mejoras amenas: estadísticas, cuenta atrás, "¿Sabías que…?", compartir,
      animaciones, modo oscuro, PWA, confeti.
- [x] Asistente IA (RAG) + n8n reparado.
- [x] Informe de seguridad (`docs/SEGURIDAD.md`).
- [x] Documentación (README, AGENTS.md, docs/).
- [x] **Roles** usuario/admin/propietario + permisos.
- [x] **Métodos de pago** (En mano/Bizum/Transferencia) en eventos de pago.
- [x] **Lotería**: ofertas + apuntes (nombre, referencia, cantidad, pagado).
- [x] **Autor** del evento y de cada foto.
- [x] **Refactor**: eliminadas páginas web duplicadas.
- [x] **Seguridad**: Qdrant y n8n a localhost; rate limiting en media-service;
      `hardening.sh` (Ollama/Postgres/ufw).
- [x] **CSP sin `unsafe-inline`** en `script-src` (tema a fichero externo).
- [x] **Perfiles** solo para autenticados + `public_stats()`; **CORS** acotado.
- [x] **Code-splitting** (rutas con `lazy()`, chunk principal ~495 kB).
- [x] **Más ideas amenas**: quiz «¿Cuánto sabes de Ciria?», refrán del día e
      imagen del día.
- [x] **Notificaciones push** (PWA): service worker + VAPID + `push_subscriptions`.
- [x] **Chat interno** de la comunidad (retirado de la web; tablas conservadas).
- [x] **Grupo de WhatsApp**: avisos automáticos y recepción de mensajes con el
  gateway autoalojado **OpenWA** (`deploy/openwa/`, panel `/admin/whatsapp`).
- [x] **Asistente IA** unificado en `assistant/` (mismo repo; ya no es un repo aparte).
- [x] **Panel de control** por secciones + buscador; el administrador solo ve
      Portada, **Tipos de Actividades** y Gestión de encuestas; Carteles dentro
      de Portada.
- [x] **Lotería**: número que se juega, números con **«Solicitar»** en la portada,
      **«Mis loterías»** (actuales + historial) y privacidad por organizador.
- [x] **Eventos**: **acompañantes** por inscripción (cuentan para el aforo).
- [x] **Chat**: **editar** los mensajes propios.
- [x] **Encuestas** gestionadas desde el panel (se votan en la portada).
- [x] **SEO**: tarjeta **Open Graph por evento** (para redes).
- [x] **2FA (TOTP)** opcional del propietario.
- [x] **Automatizaciones**: «Ejecutar ahora», historial y anti-repetición.
- [x] **Ayuda**: manual, guía y capturas actualizadas (2026-11-25) con la
      interfaz actual.
- [x] **Iconos**: catálogo ampliado (~109) y selector plegable; iconos en tipos
      de actividad, notas, grupos y automatizaciones.
- [x] **Comunidad**: mostrar/ocultar cada grupo en la web y URL de invitación
      opcional.
- [x] **WhatsApp**: reenviar mensajes a varios grupos, borrar uno a uno y limpiar
      toda la lista.
- [x] **Adjuntos** en WhatsApp y emails a suscriptores (imágenes, vídeos, audio
      y documentos).
- [x] **Reindexado asíncrono** del asistente con estado en el panel (sin timeout
      ni vaciado de Qdrant).
- [x] **Bot de Telegram**: `/reindex` y `/prod` (despliegue completo).
- [x] **Galería**: botón para pasar las fotos de un evento a «Eventos realizados»
      (subcategoría con el nombre, idempotente y sin aviso al grupo).
- [x] **Adjuntos**: enviar imágenes, vídeos, audio y documentos por WhatsApp y
      adjuntarlos a los emails de avisos.
- [x] **Gestión de Archivos**: elegir varios grupos para recibir fotos/vídeos y
      aviso cuando falta el id de WhatsApp.
- [x] **Galería y Mapa** como páginas propias (`/galeria`, `/mapa`), con el
      visor de fotos limitado a la subcategoría abierta.
- [x] **Menú móvil** reorganizado: Galería, Archivos históricos, Enlaces de
      interés y redes sociales dentro de «Más opciones».
- [x] **Usuarios (panel)**: contador, filtros por rol/ciudad y ordenación.
- [x] **Lectura en voz alta** con pausa/continuación en archivos históricos,
      información, refrán y «¿Sabías que…?».
- [x] **Recuperación automática** ante chunks antiguos y pantalla de error.
- [x] **Ayuda**: manual, guía y capturas actualizadas a la interfaz actual.
- [x] **Bot de incidencias @VillaDeCiriaOpsBot**: vigilancia web/HTTP/systemd y
      de la **sesión de OpenWA** (aviso, recordatorio cada 12 h y recuperación),
      con prueba `POST /api/media/alert-test` y panel `/admin/estado`.
- [x] **Visor de Gestión de Archivos**: modo `review` de `ImageLightbox` (zoom,
      arrastre, flechas/teclas, X/Escape; sin Reportar/Compartir/Me gusta).
- [x] **Contenido corregido**: Catastro de Ensenada (sin preguntas 34-40; 110
      casas y 30.800 fanegas), hostelería (Ventas, bar-estanco, Bar La Plaza),
      botones de voz al inicio, quiz por niveles y saludo con previsión de fin
      de semana.
- [x] **Monitorización**: healthchecks.io con avisos por email, bot de
      incidencias y monitor de UptimeRobot activo (5 min).
- [x] **Archivos de estado ignorados por Git** (`.health-state`,
      `.alert-state.json`, `.wa-session-state`, `.lottery-digest`, `.daily-weather*`).

## Pendiente

> Todo lo de **código** está implementado y **desplegado** en producción. Lo que
> queda es configuración en paneles externos o mejoras que dependen de recursos
> (modelo de IA). Ver también `docs/SEGURIDAD.md`.

### Configuración (usuario)
- [ ] Configurar proveedores **Google** y **GitHub** (OAuth) en Supabase.
- [ ] Pegar las **URLs de WhatsApp** en `/admin/comunidad`.
- [ ] Confirmar reglas de **`ufw`** (`hardening.sh`); Ollama y Postgres ya
      escuchan en `127.0.0.1`.
- [ ] (Opcional) Arreglar credencial OAuth del workflow AsistenteControlGastos.

### Seguridad (ver `SEGURIDAD.md`)
- [x] Bindear Qdrant/n8n a localhost; rate limiting media/chat.
- [x] Restringir lectura pública de **perfiles** (PII) + `public_stats()`.
- [x] CORS acotado en media-service.
- [x] Quitar `unsafe-inline` de la CSP (`script-src`).
- [ ] Valorar cookies httpOnly para la sesión (evaluado: **no viable** en SPA
      estática con cliente Supabase en navegador; se mantiene CSP estricta).
- [x] Revisar Portainer (restringido a `127.0.0.1`).

### Rendimiento / técnico
- [x] **Code-splitting** (rutas con `lazy()`).
- [x] **Migraciones de BD versionadas** (`supabase/migrations/` + runner
      `scripts/migrate.mjs` + tabla `schema_migrations`; baseline del esquema).
- [x] **Tests E2E con login** (`e2e/auth.spec.js`: evento, chat, encuesta, admin;
      se activan con `E2E_EMAIL`/`E2E_ADMIN_EMAIL`).

### Producto / mejoras
- [x] **Moderación con IA de visión** (Gemini): al subir una imagen se analiza
      en segundo plano y, si parece sensible, se marca (`moderation_flags`) y se
      avisa por correo al admin (ver `FUNCIONALIDADES.md` §7).
- [ ] Mejorar la calidad del modelo IA (proveedor con más cuota o GPU local).
- [x] **Chat interno** de la comunidad (retirado de la web; tablas conservadas).
- [x] **Notificaciones push** (PWA) además de email.
- [x] Más ideas amenas: quiz «¿Cuánto sabes de Ciria?», refrán del día e
      imagen del día.
- [x] Otras ideas amenas: **encuestas** (modal en la portada). «Vecinos por el
      mundo» se retiró de la web.
- [ ] Ampliar/organizar fotos antiguas.

### Redes sociales y community manager (n8n)

Plan detallado en [`REDES_SOCIALES.md`](REDES_SOCIALES.md).

- [x] **Fase 1**: capturar fotos/vídeos del grupo de WhatsApp (OpenWA) a R2 +
      **bandeja de aprobación** en el panel y publicación en la galería.
- [x] **Fase 2**: botones **«Compartir»** en redes (Facebook/Instagram/WhatsApp,
      sin APIs) y **redactor** de textos con IA (Gemini) en el panel.
- [x] **Fase 3 (parcial)**: **publicaciones en redes** (`social_posts`) para
      planificar/redactar publicaciones y marcarlas; **aviso al grupo** al
      publicar una foto suya; **auto-publicar en Facebook** (Página) e
      **Instagram** (cuenta profesional vinculada).
- [x] **Fase 3**: **informe semanal** de métricas (Facebook/Instagram) en el
      panel y por correo (`SOCIAL_REPORT`).
- [ ] **Fase 4**: feed de Instagram en la web, métricas y A/B de textos/horas.
- Nota: **X y Threads descartados** (X: API de pago; Threads: configuración
  inabordable) → en Threads se publica a mano desde el redactor.

## Notas

- Un cambio = un commit, con tests (lint + unit + E2E) antes de publicar.
- Mantener `AGENTS.md`, `docs/FUNCIONALIDADES.md` y este roadmap actualizados.
