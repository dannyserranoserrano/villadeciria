# Roadmap y pendientes

Estado de lo implementado y lo que queda. Marca `[x]` lo hecho.

## Hecho

- [x] Proyecto Vite unificado (web + AppKedamos, layout compartido).
- [x] Contenido a Supabase + imágenes a Cloudflare R2 (WebP).
- [x] UI de la web en React (hero, destacados, galería, mapa 360°, info,
      servicios, actividades, comunidad, legal).
- [x] Autenticación (email, Google/GitHub, enlace mágico, recuperación).
- [x] Gating por login (eventos + modales).
- [x] Responsive móvil (tests E2E con viewport móvil).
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

## Pendiente

### Configuración (usuario)
- [ ] Configurar proveedores **Google** y **GitHub** en Supabase (client id/secret).
- [ ] Pegar las **URLs de invitación** de WhatsApp en `/admin/comunidad`.
- [ ] (Opcional) Arreglar la credencial OAuth del workflow **AsistenteControlGastos**.

### Seguridad (ver `SEGURIDAD.md`)
- [ ] Bindear Qdrant/Ollama/Postgres/chat/n8n/Portainer a **localhost** + firewall.
- [ ] **Rate limiting** en los endpoints de chat (n8n incluido).
- [ ] Restringir la **lectura pública de perfiles** (PII).
- [ ] Rate limiting + CORS acotado en el **media-service**.
- [ ] Quitar `unsafe-inline` de la CSP.
- [ ] Rotar credenciales expuestas (Supabase secret, BD, R2, Gmail, Zen).

### IA
- [ ] **Moderación con IA de visión** (detección de contenido sensible y caras
      de menores → consentimiento por email). Requiere modelo de visión.
- [ ] Mejorar calidad del modelo (créditos en OpenCode Zen o GPU local).

### Producto / mejoras
- [ ] Más ideas "amenas": quiz "¿Cuánto sabes de Ciria?", frases/refranes,
      "foto de la semana", encuestas, "vecinos por el mundo".
- [ ] **Chat interno** de la comunidad (Supabase Realtime) como alternativa a
      WhatsApp.
- [ ] Ampliar fotos antiguas / reorganizar temáticas.
- [ ] Notificaciones push (PWA) además de email.

### Técnico
- [ ] **Code-splitting** (el bundle supera 500 kB).
- [ ] Cobertura de tests (E2E con login en CI usando secrets).
- [ ] Migraciones de BD versionadas (en lugar de `*.sql` sueltos).
- [ ] Añadir `updated_at` / auditoría donde haga falta.

## Notas

- Prioridad de seguridad: las acciones marcadas como Alta en `SEGURIDAD.md`.
- Mantener `AGENTS.md` y `docs/FUNCIONALIDADES.md` actualizados con cada cambio.
