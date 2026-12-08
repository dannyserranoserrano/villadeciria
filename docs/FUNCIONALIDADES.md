# Funcionalidades

Todas las características de la web y de AppKedamos, por módulo.

## 1. Web pública (villadeciria.com)

- **Portada (`/`)**:
  - **Hero** a pantalla completa con imagen del castillo (R2), **widget del
    tiempo** (Open-Meteo) y botones **«Explorar Ahora»** y **«Galería
    Multimedia»**.
  - **Banner de AppKedamos** con contador de eventos y accesos.
  - **Lugares Destacados**: carrusel con los rincones del pueblo, flechas,
    indicadores y apertura de la foto a pantalla completa.
  - **Información de la Villa**: historia, arquitectura y gastronomía, con
    «Leer más», **lectura en voz alta** y tarjeta de Archivos históricos.
  - **«El pueblo en un vistazo»**: cajas con el próximo evento y cuenta atrás,
    calendario del mes, encuestas (resultados y fecha de fin), clasificación del
    quiz, cartel/notas, asistente, sugerencias y botones de Mapa y Galería.
  - **¿Qué puedo hacer?**: consejos de la portada (tabla `home_tips`), con
    acciones y secciones **actuales**: eventos, galería, lotería, asistente,
    archivos históricos, mapa, calendario y buzón de sugerencias. Ya no se
    recomienda «Vecinos por el mundo», que fue retirado.
  - **Juegos y curiosidades**: imagen del día (visible en escritorio), refrán,
    «¿Sabías que…?» (rota cada **30 s** y se detiene mientras se escucha, para
    que no se corte la voz) y quiz con clasificación; los botones **Escuchar**
    pausan y continúan la lectura.
  - **Qué hacer en Ciria**: actividades y fiestas con filtros (Todos,
    Senderismo, Festividades, Cultura…) y detalle en modal.
- **Quiz** (dentro de «Juegos y curiosidades»): tres niveles **estrictos**:
  **Fácil** con lugares y servicios actuales, **Medio** con información de la
  villa (arquitectura, gastronomía, fiestas, población y web) y **Difícil** con
  historia, documentos y fechas. Cada acierto suma 1, 2 o 3 puntos según el
  nivel; cada fallo resta 1. La clasificación suma los puntos por usuario.
- **Galería (`/galeria`)** y **Mapa (`/mapa`)**: páginas propias. Galería
  muestra todas las categorías, subcategorías, vídeos y eventos realizados; el
  visor de fotos recorre solo la subcategoría abierta. Mapa integra Google Maps,
  la lista de puntos con «Cómo llegar» en móvil y la vista 360°.
- **Información y Actividades**: `/informacion` y `/actividades` redirigen a sus
  secciones de la portada; `/servicios` redirige a `/`.
- **Comunidad (`/comunidad`)**: grupos/canales (WhatsApp) con botón «Unirse».
  En móvil, las **redes sociales** (Facebook, Instagram y YouTube) están dentro
  de **Más opciones**; en escritorio, en el menú Comunidad y en el pie.
- **Archivos históricos (`/historia`)**: biblioteca digital de documentos
  antiguos de Ciria, con filtros por categoría y periodo, visor de páginas
  (imagen + transcripción), búsqueda, zoom, pantalla completa, impresión,
  descarga PDF y **lectura en voz alta** con botón «Escuchar» que pausa y
  continúa. Incluye el Catastro de Ensenada (1752), el Diccionario de
  Madoz (1847), cartografía histórica (53 hojas), 22 manuscritos de PARES
  (1492-1791), impresos (Loperráez, Miñano, gacetas, Revista de Soria) y un
  índice onomástico buscable (`/historia/indice`).
- **Calendario (`/calendario`)**: vista mensual de los próximos eventos (marca
  los días con eventos y muestra el detalle al pulsar), **buscador de eventos**
  por nombre y, debajo, la **agenda del mes** con la hora de cada evento.
- **Legal (`/legal/:slug`)**: privacidad, términos, aviso y **aviso de lotería
  y pagos** (la web no recoge dinero).
- **Volver**: todas las páginas (excepto la portada) tienen arriba un botón
  **«Volver»** que regresa a la pantalla anterior (o a la sección si entras
  directo); los diálogos y visores (novedades, galería, vídeo, imagen) se cierran
  con la **X**; el visor de fotos también con **Escape** y se recorre con
  **←/→**. El visor de archivos históricos añade pantalla completa, impresión
  y descarga en PDF.
- **Buzón de sugerencias** (ventana emergente; ya no es una página propia):
  cualquiera puede escribirnos (sin registro) para proponer mejoras, avisar de
  errores o hacer consultas; el mensaje llega por correo a
  `villadeciria@gmail.com` (con campo opcional de nombre y correo de contacto, y
  protección anti-bots). Se abre desde el menú **Comunidad**, el **pie**, el
  botón de la **portada** y desde **Ayuda**.
- **Compartir**: botones para compartir **fotos** (visor público de la galería; el visor de
  **revisión** del panel no muestra Compartir, Reportar ni Me gusta) y
  **eventos** en **WhatsApp, Facebook e Instagram** (y copiar el enlace), sin depender de
  APIs.
- **Widgets**: asistente IA (chat), modo oscuro, animaciones al hacer scroll,
  aviso **instalar app** (PWA), **confeti**.

## 2. Autenticación

- Registro y login con **email/contraseña** (Supabase).
- **Login social**: **Google** y **GitHub** (OAuth).
- **Enlace mágico** (acceso sin contraseña por email).
- **Recuperación de contraseña**: el enlace del correo abre un aviso para
  **escribir la nueva contraseña** (también al restablecerla el propietario).
  **Cambio de contraseña** en «Mi perfil» (pide la actual).
- **Verificación en dos pasos (2FA/TOTP)**: opcional para el **propietario**
  (se activa desde **Mi perfil**, con app de autenticación). Se pide al entrar
  con **email/contraseña**; con **Google/GitHub** no (el proveedor ya autentica).
- Los campos de contraseña permiten **verla al mantener pulsado** el icono del
  ojo (se oculta al soltar), para comprobar que está bien escrita.
- **Gating**: sin sesión solo se ve lo básico (hero, destacados, galería-resumen,
  mapa, info) **y los eventos** (lista y fichas, solo lectura); **los modales de
  galería y las acciones** (inscribirse, crear/editar eventos, lotería, chat)
  requieren login.
- **CAPTCHA (Cloudflare Turnstile)**: verificación de seguridad en el
  **login/registro/recuperación**, en el **buzón de sugerencias** y en el **chat
  del asistente** para quien **no ha iniciado sesión** (con sesión no se pide).
  Es opcional: se activa al definir `VITE_TURNSTILE_SITE_KEY` (front) y
  `TURNSTILE_SECRET_KEY` (servidor). Igual que en GastosControl.
- Roles: `0` usuario, `1` administrador, `2` propietario (ver §12).

## 3. AppKedamos (eventos y actividades)

- **Eventos** (`/eventos`): lista de próximos y pasados (**visible sin sesión**);
  crear/editar/borrar requiere sesión.
  Se puede fijar una **fecha de fin de inscripción**: pasada esa fecha ya no se
  admite a nadie (bloqueado también en la base de datos). Cuando el evento ya ha
  pasado, se **elimina solo** y se **avisa por correo al organizador**.
- **Informativa o con inscripción**: cada entrada puede ser una **actividad
  informativa** (solo aparece en el calendario para avisar; **no** permite
  apuntarse y el precio es informativo) o un **evento con inscripción**. El
  **precio** puede quedar **«Sin definir»** (si es de pago y no se indica
  cantidad) — **nunca** se muestra como «Gratis» por error (0 € = Gratis).
- **Detalle** (`/eventos/:id`): datos, **participantes**, **inscribirse**
  (con confeti), **compartir por WhatsApp**, **imágenes del evento** y
  **«Añadir a mi calendario»** (.ics para el móvil). Los eventos pueden tener
  **aforo (plazas)**; si se llena, se puede **apuntar a la lista de espera** y se
  **avisa (correo y push)** cuando se libera una plaza. Tras inscribirte puedes
  **añadir acompañantes** (nombres): cuentan para el **aforo** y solo tú los
  editas (los demás ven el total de personas).
- **Iconos** representativos por evento (catálogo amplio —naturaleza, deporte,
  comida, cultura, juegos, dinero, trofeos, música y fiestas— compartido con los
  tipos de actividad, las notas/sugerencias y los grupos).
- **Fotos a «Eventos realizados»**: el creador o un admin puede copiar las fotos
  de un evento a la galería (categoría `eventos-realizados`, subcategoría con el
  nombre del evento) desde el detalle del evento, sin quitarlas del evento y sin
  duplicarlas si se pulsa varias veces.
- **Mis reservas** (`/mis-reservas`): ver y cancelar.
- **Perfil** (`/perfil`): datos, cambio de contraseña, **preferencias de avisos**
  y **notificaciones push**, organizados en **secciones plegables** (acordeón).
- **Eliminar la propia cuenta**: desde el perfil, con confirmaciones y aviso. El
  contenido del usuario se conserva y pasa a mostrarse como **«Usuario
  eliminado»**.
- **Tipos de Actividades** (catálogo con icono) y **usuarios** (admin).

## 4. Galería multimedia

- **Categorías** y **subcategorías** gestionables desde el admin
  (crear/editar/borrar; miniatura por URL o archivo). El **propietario** puede
  marcar cada categoría como **pública** (se ve sin iniciar sesión) o
  **requiere login** (por defecto), y **ocultarla** de la web pública (casilla
  **visible**; una categoría oculta tampoco se avisa en el grupo de WhatsApp).
- Al abrir una categoría con subcategorías → **tarjetas de subcategoría** (con
  miniatura) → dentro, solo las imágenes de esa subcategoría.
- **Visor** con flechas (prev/next), teclado, contador, **Me gusta**, compartir
  y **Reportar**. Las flechas recorren solo las fotos de la subcategoría abierta.
  Incluye **zoom** con botones +/−, rueda del ratón, doble clic o pellizco, y
  arrastre para moverse por la imagen ampliada.
- **Vídeos** de YouTube (añadir por URL desde el admin).
- **Eventos realizados**: imágenes subidas por el creador del evento
  (convertidas a **WebP**), agrupadas por evento. Si se **borra el evento**, sus
  fotos **pasan a la galería** (categoría «Eventos realizados», subcarpeta = nombre
  del evento) y se pueden gestionar/eliminar desde el panel.

## 5. Panel de control (admin, `/admin`)

Agrupado en secciones (**Contenido**, **Comunidad**, **Gestión de Usuarios y
Eventos**, **Automatización y sistema**, **Moderación**) con un **buscador** para
encontrar cada opción. El **administrador** solo ve **Portada**, **Tipos de
Actividades** y **Gestión de encuestas**; el resto es exclusivo del **propietario**.

- **Tipos de Actividades**: catálogo de tipos (nombre, gratis/pago e **icono**
  representativo, que se muestra junto al tipo en los eventos). Un tipo **en uso
  por eventos no se puede borrar** hasta reasignar esos eventos.
- **Usuarios** (solo propietario): **contador total**, **buscador** y filtros por
  **rol** y **ciudad**, con ordenación por **nombre, correo, ciudad o rol**. La
  **lista está plegada por defecto** y muestra nombre, correo y rol; al pulsar un
  usuario se despliega la configuración: edición de los datos (nombre,
  apellidos, ciudad), cambio de rol, **activar/desactivar los avisos**, guardar y
  **enviar un enlace para restablecer la contraseña**. También hay **guardar
  todo**.
- **Galería**: categorías, subcategorías, imágenes y vídeos. En **Imágenes** se
  suben fotos eligiendo **categoría** y **subcategoría**, y cada categoría tiene
  un **selector de portada** con **miniaturas**.
- **Gestión de Archivos** (`/admin/multimedia`): **subir imágenes** a
  la galería y la **bandeja de fotos/vídeos** del grupo de WhatsApp, con un
  **selector de los grupos** de los que recibir archivos (**varios a la vez**);
  salen **todos** los grupos de Configuración de Grupos y los que no tienen id de
  WhatsApp se marcan como **«falta id de WhatsApp»**; cada elemento indica el
  **grupo** del que llegó (revisar y publicar en la galería, rechazar o subir
  vídeos a YouTube). Al pulsar una miniatura se abre un **visor en grande** con
  **zoom** (botones +/−, rueda del ratón, doble clic o pellizco), **arrastre**
  cuando está ampliada, **flechas** para recorrer las fotos de la lista y cierre
  con la X o Escape; la publicación o el rechazo se hacen en la ficha de cada
  foto. Es el mismo `ImageLightbox` de la galería pública, en **modo revisión**:
  oculta Compartir, Reportar y Me gusta; admite flechas y teclas ←/→, y aplica a
  fotos pendientes, publicadas y rechazadas.
- **Gestión de encuestas** (`/admin/encuestas`): crear encuestas (pregunta +
  opciones, una por línea, y fecha de fin opcional) y ver/borrar las existentes.
- **Notificaciones** (`/admin/comunidad`, con **pestañas**):
  - **Emails**: enviar correo informativo a los suscriptores (con contador de
    suscriptores y push) y **adjuntar imágenes, vídeos o documentos** (máx. 5
    archivos y 15 MB en total).
  - **WhatsApp**: estado, **selector de grupo**, **redacción con IA** (puntos),
    enviar **texto y adjuntos** (imágenes, vídeos, audio o documentos) y últimos
    mensajes (plegados) con **Reenviar** a uno o varios grupos, **Borrar** cada
    mensaje y **Limpiar lista** para vaciarlos todos.
  - **Configuración de Grupos**: gestión de enlaces; se puede indicar el **id de
    WhatsApp** del grupo (se puede elegir de la lista de grupos de la cuenta y
    queda disponible para enviar), elegir un **icono** del
    catálogo, marcar si el grupo **aparece en la página pública de Comunidad** y
    marcar **recibir fotos y vídeos** de ese grupo (se gestionan en **Gestión de
    Archivos**). La **URL de invitación es opcional** (hay grupos sin enlace para
    compartir); si falta, la tarjeta se muestra sin botón de unirse.
- **Publicaciones en Redes** (`/admin/redes`, ex «Calendario de redes»): planificar
  publicaciones (red, texto, **imagen elegida de la galería** por categoría,
  fecha), redactarlas con IA y publicarlas (**«Publicar ahora»** para enviar al
  momento, sin esperar fecha); las redes se marcan con **checks** (por defecto
  ninguna marcada); se pueden elegir **varias redes a la vez** (crea una publicación
  por red). Se publica de verdad en **Facebook** (Página), **Instagram** (cuenta
  profesional vinculada) y **WhatsApp** (eligiendo el **grupo destino**, con la
  **imagen adjunta**; si el envío de la imagen falla, se manda la URL). Las que
  llevan **fecha** se publican **solas a su hora**. La lista de publicaciones
  está **plegada por defecto**: los filtros
  (Todas/Borradores/Programadas/Publicadas) la despliegan, y las publicadas no
  muestran editar ni compartir.
- **Informe de redes**: métricas de **Facebook** e **Instagram** (seguidores,
  alcance y últimas publicaciones), en **Panel → Informe de redes**, con envío
  por **correo**; y **envío semanal automático** si `SOCIAL_REPORT=true`.
- **Auto-publicación diaria**: elige una foto de la galería, **mira la imagen**
  (IA de visión) y genera un texto acorde con lo que se ve (+ hashtags), y la
  publica en **Facebook** e **Instagram** (`SOCIAL_AUTOPUBLISH`, hora, minutos,
  redes e imagen configurables desde el panel). Registra cada envío y la
  **última ejecución**.
- **Automatizaciones** (`/admin/automatizaciones`): lista **plegable** de todo lo
  automático, con **activar/desactivar**, **editar** y **borrar**. Cada una muestra
  solo lo que aplica: **nombre**, **icono** (del catálogo, solo para identificarla
  en el panel), **canal**, **grupo** (WhatsApp), **contenido**
  (manual/IA), **imagen**, **frecuencia** y **hora con minutos**; la de redes
  permite elegir **Facebook/Instagram** y la **imagen** (aleatoria o URL), y la de
  avisos al grupo elegir **qué avisos** publicar (eventos/actividades/galerías).
  Las **personalizadas** se pueden **probar al momento** con **«Ejecutar ahora»**
  y muestran su **historial de ejecuciones** (fecha, resultado OK/error y el texto
  enviado). Si el contenido es **IA**, evita **repetir** el mensaje de días
  anteriores. Incluye una automatización de **avisos por correo** en la que se
  eligen los **tipos** que se envían (eventos, actividades, galerías y
  recordatorios).
- **Carteles (IA)** (dentro de **Portada**): sube la foto de un **cartel de fiestas** y la
  **IA de visión** extrae el **título principal** del cartel y los actos (nombre,
  fecha, hora, lugar y **precio** si lo indica) **y propone el texto del aviso**;
  el título se antepone al nombre de cada acto (**Título / Acto**, p. ej.
  «Halloween 2026 / Manualidades»). Se revisan, se **crean en el calendario** y el
  aviso se puede editar, copiar o **enviar al grupo**; el cartel se puede publicar
  en la **portada** y en **Facebook/Instagram** (con el texto del aviso).
- **Estado del sistema** (`/admin/estado`): servicios, conexión de WhatsApp,
  tokens de redes, avisos de Telegram, última ejecución de cada automatización y
  botón **«Reindexar asistente»** (actualiza lo que sabe el chat: lugares,
  información, actividades, festividades, eventos, **Ayuda y Novedades**). La
  reindexación se ejecuta **en segundo plano** y el panel muestra el progreso
  hasta terminar (evita timeouts en ingestas largas). Además el asistente se
  **reindexa solo cada día** (timer) y **al crear/editar/borrar un evento**.
- **Bots de Telegram**: el de **operaciones** (`@VillaDeCiriaBot`, comandos
  `/estado`, `/logs`, `/deploy`, `/reindex`…; `/prod` solo muestra instrucciones
  y **no** requiere `/clave`) y el de **incidencias** (`@VillaDeCiriaOpsBot`),
  documentados en `docs/BOT_TELEGRAM.md` y `docs/MONITORIZACION.md`.
- **Estadísticas** (Matomo): abre Matomo (`/matomo/`) en una **ventana nueva**.
- **Portada** (`/admin/portada`, con pestañas **Notas** / **Carteles**): en
  **Notas** se gestionan las notas/sugerencias que se muestran cuando no hay
  cartel; en **Carteles** se publica el **cartel de la portada** (visible hasta su
  fecha) y el análisis de **carteles con IA** (ver más abajo).
- **Reportes**: revisar imágenes reportadas (eliminar/resolver).
- **Mensajes del chat** (`/admin/mensajes`): revisar y borrar mensajes del chat
  de la comunidad (con buscador).
- **Preguntas del asistente**: qué le pide la gente al chat (más repetidas y
  últimas).

## 6. Avisos (email y push)

- **Suscripción** por usuario con **preferencias** por tipo: avisos de eventos,
  nuevas actividades, nuevas galerías y recordatorios.
- Envío **automático** (cada 2 min) al crear eventos/actividades/galerías y
  **recordatorio** el día antes del evento; a quien **se ha apuntado** al evento
  le llega además un **push** de recordatorio.
- **Envío manual** de avisos desde el admin.
- **Lotería**: quien publica una oferta recibe un **resumen diario** (email y
  push) con las solicitudes nuevas (comprador, boletos, importe y pago).
- **Confirmaciones**: al **inscribirse en un evento** o **apuntarse a una
  lotería** se recibe un **correo de confirmación**.
- **Notificaciones push (PWA)**: el usuario las activa en su perfil; el
  `service worker` (`public/sw.js`) muestra el aviso aunque la web esté cerrada.
  El envío usa **VAPID** (`web-push`) desde `notify-events.mjs` a las
  suscripciones guardadas en `push_subscriptions`.
- **Grupo de WhatsApp**: mediante el gateway autoalojado **OpenWA**
  (`deploy/openwa/`, API propia en `127.0.0.1:2785`) se pueden **enviar avisos**
  al grupo del pueblo (nuevos eventos/actividades/galerías, si
  `WHATSAPP_NOTIFY_GROUP=true`) y **registrar sus mensajes** por webhook
  (firmado con HMAC) en la tabla `whatsapp_messages`, visibles en
  **Panel → WhatsApp**. La **sesión se vigila** y avisa si deja de estar
  `READY` (hay que revincular por *pairing code*; ver `MONITORIZACION.md`). Es
  una integración **no oficial** (riesgo de baneo
  asumido: número dedicado, uso informativo y opt-in).
- **Buenos días + tiempo**: automatización diaria configurable en **Panel →
  Automatizaciones** (por defecto a las 9:01). Envía un saludo con la
  **previsión de Ciria** (Open-Meteo: cielo, mín./máx., lluvia y viento), el
  **próximo evento** con fecha relativa correcta («hoy», «mañana» o el día
  concreto), la **previsión del sábado y del domingo si es viernes**, y una
  **sugerencia rotativa** sobre la web, los eventos o Ciria que no se repite
  hasta agotar el banco.
- **Fotos del grupo** (bandeja): las **fotos/vídeos** que los vecinos envían a
  los grupos indicados (`WHATSAPP_MEDIA_CHAT_IDS`, p. ej. «Fotos y Vídeos de
  Ciria») se descargan a **R2** y quedan en **Panel → Comunidad → Fotos del
  grupo** como *pendientes*. El admin las **publica en la galería** (eligiendo
  categoría y subcategoría) o las **rechaza**. Las imágenes se convierten a WebP.
  Al publicar, se **avisa al grupo** de donde vino la foto. Los **vídeos** se
  pueden **descargar** o **subir a YouTube** (borrador/no listado para editarlos
  en Studio).
- **Redactor para redes**: en «Fotos del grupo» (pestaña *Publicadas*) se puede
  **generar con IA** un texto (frase + hashtags) para Instagram/Facebook,
  editarlo, copiarlo y compartirlo; e **descargar la imagen** para subirla a
  Instagram.
- **Aviso de galería**: al subir **fotos nuevas a la galería**, se **avisa al
  grupo de WhatsApp** para que las vean (una sola vez, agrupado).
- **Correos de cuenta**: **bienvenida** al registrarse, **despedida** al
  eliminar la cuenta y **aviso** al cambiar la contraseña. Las notificaciones
  (email) quedan **activadas por defecto** para todos los usuarios.
- **Aviso de evento al grupo**: X minutos antes de cada evento se publica en el
  grupo un **mensaje con IA** («va a empezar…»). Configurable en Automatizaciones.
- **Avisos por Telegram** (dos bots diferenciados):
  - **@VillaDeCiriaBot** (`telegram-bot.mjs`): comandos de operación y avisos
    puntuales al propietario (p. ej. nuevas sugerencias del buzón).
  - **@VillaDeCiriaOpsBot** (`alerts.mjs` + `notify-events.mjs` +
    `wa-session-alert.mjs`; `ALERT_TELEGRAM_BOT_TOKEN`,
    `ALERT_TELEGRAM_CHAT_ID`, recordatorio `WA_ALERT_REMINDER_HOURS` = 12 h):
    avisa de la web, servicios HTTP (media/chat/n8n/OpenWA), unidades systemd
    (media, telegram, chat-api, apache2), la **sesión de OpenWA** (bajada →
    recordatorios → recuperación), publicaciones fallidas, correos encolados y
    copias fallidas. Con `ALERT_TELEGRAM_CHAT_ID` vacío usa `TELEGRAM_CHAT_ID`.
- **Mención a la web**: **todas** las salidas (correo, WhatsApp, Facebook e
  Instagram) terminan con `https://www.villadeciria.com`.

## 7. Moderación

- **Borrado** de cualquier imagen por el admin (galería y eventos).
- **Reportar** imágenes (los usuarios) → panel de reportes del admin.
- **Consentimiento de menores**: casilla obligatoria al subir imágenes de
  eventos.
- **Moderación automática con IA de visión** (Gemini): al subir una imagen, se
  analiza en segundo plano y, si parece sensible (desnudos, violencia,
  menores), se **marca** (`moderation_flags`), se avisa por **correo al admin** y
  aparece en **Reportes → Moderación automática**.

## 8. Asistente IA

- Chat flotante con RAG sobre el contenido del pueblo (historia, rutas,
  gastronomía, servicios, fiestas…). Ver [ASISTENTE_IA.md](ASISTENTE_IA.md).
- Las **preguntas se registran** (`chat_logs`); el panel incluye **«Preguntas del
  asistente»** con las más repetidas y las últimas.

## 9. Experiencia y accesibilidad

- **Mobile-first**, responsive (menú móvil, footer reducido, tamaños adaptativos
  y **espaciados más compactos** en pantallas pequeñas).
- **Tipografía unificada** en la web: **Pacifico** para los títulos de sección
  y de página (estilo rústico) y **Montserrat** para el texto y los títulos de
  tarjeta. AppKedamos conserva una tipografía moderna (Poppins en la marca).
- **Modo oscuro** persistente.
- **Lectura en voz alta** con `SpeechButton`: escuchar, pausar y continuar, con
  limpieza de Markdown y control único (solo suena un texto a la vez). Los
  botones se sitúan **al inicio de la sección o del modal** (info, refrán,
  «¿Sabías que…?», transcripciones).
- **Recuperación ante versiones antiguas**: si falta un chunk tras un despliegue,
  la app recarga una vez con un parámetro anticaché; si persiste, muestra un
  aviso con «Recargar» (nunca una pantalla en blanco).
- **Menú móvil** con Galería, Archivos históricos, Enlaces de interés y «Más
  opciones» (redes sociales dentro).
- **PWA** instalable (manifest, iconos, aviso de instalación, **service worker**
  con **notificaciones push**).
- **SEO**: título, descripción, JSON-LD básico, iconos.
- **Animaciones** suaves (respeta `prefers-reduced-motion`).

## 10. Lotería

- Página **`/loteria`** (requiere sesión): ofertas de lotería que ofrecen los
  vecinos ("traigo números de…").
- **Aviso legal** visible: la web **no vende lotería ni recoge dinero**; es solo
  un punto de contacto y los pagos se acuerdan entre particulares
  (`/legal/loteria`).
- El oferente puede añadir un **enlace de pago** opcional (Bizum del banco,
  Revolut…) para que el comprador pague **sin ver su teléfono**.
- Cada oferta: título, **número que se juega** (obligatorio), descripción, precio
  por participación, fecha límite, **método de pago** y **datos de pago** (los
  pone quien ofrece los números) y quién la ofrece.
- **Gestión**: el **creador** puede borrar su oferta y **marcar los apuntes**
  como pagados; el **propietario** también puede **borrar** cualquier oferta. La
  **lista de compradores** solo la ve el organizador de esa oferta.
- **Números en la portada**: mientras un número tiene el plazo abierto, el
  recuadro de la portada muestra **cada número con un botón «Solicitar»**; al
  pulsarlo se abre un **modal** para indicar **nombre, referencia y número de
  participaciones**. Los números **desaparecen** al pasar su fecha límite. Si no
  hay números publicados, ese recuadro muestra el contador de **fotos**.
- **Apuntarse** con: **nombre**, **referencia del pueblo** (p. ej. "familia
  Polo"), **cantidad** y notas; importe calculado. El método de pago es el que
  fijó quien publicó la oferta.
- **Privacidad**: la **lista de compradores** (nombre, referencia, boletos,
  importe y estado de pago) y el **estado** solo los ve el **organizador de esa
  oferta** (y cada comprador, sus propios apuntes). El resto solo ve el **total
  de décimos/boletos vendidos**.
- **Marcar pagado/pendiente** solo lo puede hacer el **organizador** (quien
  cobra). El **organizador** o el **propio comprador** pueden **quitar** un
  apunte.
- Si el **organizador retira** la compra de otra persona, debe indicar un
  **motivo**; el comprador recibe un **correo** avisándole de la retirada y el
  motivo.
- El oferente (o el **propietario**) borra la oferta. Cualquier usuario logueado
  puede crear una oferta.
- Pasada la **fecha límite** ya no se admiten más apuntes (bloqueado también en
  la base de datos) y la oferta se **cierra** (deja de mostrarse en `/loteria`;
  se conserva para el **historial**), avisando por correo al organizador.
- **Mis loterías** (`/mis-loterias`, en el menú de usuario): tus solicitudes con
  **cantidad**, importe y **estado** (pagado/pendiente), en dos pestañas:
  **Actuales** (plazo abierto) e **Historial** (todas las compradas, desde
  siempre).
- **Avisos al oferente**: recibe por **email** (y push, si la tiene activada) un
  **resumen diario** con las solicitudes nuevas —comprador, nº de boletos,
  importe y estado del pago—. Se envía una vez al día (por defecto a las 20:00)
  solo si ese día ha habido apuntes.

## 11. Métodos de pago

- Catálogo gestionable por admin (`/admin/pagos`): solo los **tipos** de pago
  (**En mano**, **Bizum**, **Transferencia**, **Otro**), **sin datos
  personales**.
- Los **datos de pago** concretos (teléfono de Bizum, IBAN…) los añade **quien
  crea el evento o la oferta de lotería** (son suyos y privados) y se muestran
  al comprador en el detalle.
- En eventos **de pago** se elige el método y se muestra en el detalle, junto a
  un **aviso legal** de que la web no recoge dinero y el pago es directo con el
  organizador.
- **Enlace de pago opcional** (Bizum del banco, Revolut, transferencia…): si el
  organizador o el oferente lo rellena, el comprador ve un botón **«Pagar
  online»** y **no se muestra el teléfono** ni los datos personales. La web no
  gestiona el cobro.

## 12. Roles y permisos

- `0` **Usuario**, `1` **Administrador**, `2` **Propietario**
  (`villadeciria@gmail.com`, no degradable).
- El **propietario** gestiona todo (usuarios, roles y el resto del panel); el
  **administrador** se limita en el panel a **Portada**, **Tipos de Actividades**
  y **Gestión de encuestas**; el **usuario** participa y gestiona lo suyo.
- Los eventos muestran **quién los creó** y cada foto de evento **quién la subió**.

## 13. Funciones retiradas

- **Chat de la comunidad** (`/chat`) y **Vecinos por el mundo** (`/vecinos`) se
  retiraron de la web. Las tablas `messages` y `world_neighbors` se conservan en
  la base de datos, pero ya no tienen rutas ni accesos activos.
- La **foto de la semana** se sustituyó por la **imagen del día** y el bloque de
  juegos y curiosidades actual.

## 14. Encuestas

- Se abre como **modal** desde el botón **«Ver y votar»** de la portada
  (requiere sesión). En la portada solo se muestran resultados y fecha de fin.
- Si hay **varias encuestas**, se muestran en **carrusel** (una a la vez, con
  flechas e indicadores); con una sola, se muestra directamente.
- El **administrador** crea las encuestas desde el panel (**Gestión de encuestas**,
  `/admin/encuestas`) y puede borrarlas; los usuarios **votan** (requiere sesión)
  y pueden **cambiar su voto**. Se muestran **barras con porcentajes** y total de votos.
- Se puede fijar una **fecha de fin**: pasada esa fecha se **cierra la votación**
  y se muestran **solo los resultados** (bloqueado también en la base de datos).

## 15. Ayuda y novedades

- Página **`/ayuda`** con **tres pestañas** y **buscador**:
  - **Manual de uso**: apartados **plegables** (se abren al pulsarlos) con los
    pasos, ordenados según el uso de la web y con una o varias **capturas
    reales** cuando existen (los apartados sin captura se muestran sin imagen).
    Orden: primeros pasos, asistente IA, panel informativo, calendario, juegos y
    curiosidades, lugares destacados, galería, mapa, información, archivos
    históricos, qué hacer en Ciria, entrar, mi perfil, cerrar cuenta, eventos,
    loterías, grupos de WhatsApp, sugerencias, mis reservas, mis loterías y
    ayuda.
  - **Guía**: descripción de cada sección, con enlaces directos.
  - **Novedades**: registro de cambios con fecha (lo más reciente primero).
- Las **capturas** del manual viven en R2 (`uploads/ayuda/`) y se referencian en
  `src/apps/web/manualContent.js` (`ayudaImg(<fichero>)`). Se actualizan con
  `scripts/capturas-ayuda.mjs` y se suben a R2 (categoría oculta «Ayuda» de la
  galería).
- Las capturas también se pueden usar como **imagen** en las automatizaciones de
  WhatsApp (p. ej. `https://villadeciria.com/media-img/uploads/ayuda/…`).
