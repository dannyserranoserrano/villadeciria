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

## Pendiente

### Configuración (usuario)
- [ ] Configurar proveedores **Google** y **GitHub** en Supabase.
- [ ] Pegar las **URLs de WhatsApp** en `/admin/comunidad`.
- [ ] Ejecutar `sudo ./deploy/hardening.sh` (Ollama/Postgres/ufw).
- [ ] **Rotar credenciales** que pasaron por el chat (Supabase secret, BD, R2,
      Gmail, Zen).
- [ ] (Opcional) Arreglar credencial OAuth del workflow AsistenteControlGastos.

### Seguridad (ver `SEGURIDAD.md`)
- [x] Bindear Qdrant/n8n a localhost; rate limiting media/chat.
- [ ] Restringir lectura pública de **perfiles** (PII) → en curso.
- [ ] CORS acotado en media-service → en curso.
- [ ] Quitar `unsafe-inline` de la CSP.
- [ ] Valorar cookies httpOnly para la sesión.
- [ ] Revisar Portainer (restringir/deshabilitar).

### Rendimiento / técnico
- [ ] **Code-splitting** (bundle > 500 kB) → en curso.
- [ ] Migraciones de BD versionadas (ahora `*.sql` sueltos).
- [ ] Ampliar cobertura de tests (E2E con login en CI).

### Producto / mejoras
- [ ] **Moderación con IA de visión** (contenido sensible + caras de menores →
      consentimiento por email). Requiere modelo de visión.
- [ ] Mejorar calidad del modelo IA (créditos OpenCode Zen o GPU local).
- [ ] **Chat interno** de la comunidad (Supabase Realtime).
- [ ] **Notificaciones push** (PWA) además de email.
- [ ] Más ideas amenas: quiz "¿Cuánto sabes de Ciria?", frases/refranes,
      "foto de la semana", encuestas, "vecinos por el mundo".
- [ ] Ampliar/organizar fotos antiguas.

## Notas

- Un cambio = un commit, con tests (lint + unit + E2E) antes de publicar.
- Mantener `AGENTS.md`, `docs/FUNCIONALIDADES.md` y este roadmap actualizados.
