// Manual de uso paso a paso de la web y AppKedamos.
// - `icon`   → icono de la sección (Remixicon)
// - `images` → capturas de la sección, servidas por `ayudaImg(f)` desde la
//   categoría «Ayuda» de la galería (R2). Si la lista está vacía o no existe,
//   la sección se muestra sin captura.
// - cada paso: { t: "texto", i: "icono" }
const ayudaImg = (f) => `https://villadeciria.com/media-img/uploads/ayuda/${f}`;

export const MANUAL = [
  {
    id: "primeros-pasos",
    icon: "ri-home-5-line",
    title: "Primeros pasos",
    images: [ayudaImg("portada.webp"), ayudaImg("menu-movil.webp")],
    steps: [
      { t: "La portada reúne el tiempo, el próximo evento, el calendario, las encuestas, la clasificación del quiz y los accesos a Mapa y Galería.", i: "ri-home-5-line" },
      { t: "En móvil, pulsa el menú ☰: Inicio, Galería, Eventos, Calendario, Archivos históricos, Enlaces de interés y Ayuda.", i: "ri-menu-line" },
      { t: "«Más opciones» guarda Información, Qué hacer, Comunidad, Lotería, Índice histórico y las redes sociales.", i: "ri-arrow-down-s-line" },
      { t: "Para participar (eventos, lotería, encuestas…) necesitas cuenta: pulsa «Entrar» o «Registrarse».", i: "ri-login-box-line" },
      { t: "Puedes entrar con email y contraseña, con Google/GitHub o con un enlace mágico por correo.", i: "ri-google-fill" },
    ],
  },
  {
    id: "asistente-ia",
    icon: "ri-robot-2-line",
    title: "Asistente IA",
    images: [ayudaImg("asistente-ia.webp")],
    steps: [
      { t: "Abre el asistente con el botón flotante de abajo a la derecha o con «Asistente» en el menú.", i: "ri-chat-3-line" },
      { t: "Pregúntale lo que quieras del pueblo: historia, rutas, gastronomía, monumentos, fiestas o servicios.", i: "ri-question-answer-line" },
      { t: "Responde al momento y puedes seguir la conversación. Si no has iniciado sesión puede pedir una verificación anti-bots.", i: "ri-magic-line" },
    ],
  },
  {
    id: "panel-informativo",
    icon: "ri-dashboard-line",
    title: "Panel informativo",
    images: [ayudaImg("panel-informativo.webp")],
    steps: [
      { t: "En «El pueblo en un vistazo» tienes cajas con el próximo evento y su cuenta atrás, el calendario del mes, las encuestas y la clasificación del quiz.", i: "ri-calendar-event-line" },
      { t: "También aparecen el cartel de fiestas o las notas del pueblo, el asistente, el buzón de sugerencias y los botones de Mapa y Galería.", i: "ri-lightbulb-line" },
      { t: "Pulsa una caja para abrir su sección o su ventana; las encuestas muestran los resultados y la fecha de fin.", i: "ri-external-link-line" },
    ],
  },
  {
    id: "calendario",
    icon: "ri-calendar-2-line",
    title: "Calendario de eventos y fiestas",
    images: [ayudaImg("calendario.webp")],
    steps: [
      { t: "El «Calendario» marca los días con eventos del mes.", i: "ri-calendar-line" },
      { t: "Pulsa un día para ver el detalle; arriba hay un buscador de eventos por nombre.", i: "ri-search-line" },
      { t: "Debajo verás la agenda del mes con la hora de cada evento; cambia de mes para ver otros.", i: "ri-time-line" },
    ],
  },
  {
    id: "juegos",
    icon: "ri-gamepad-line",
    title: "Juegos y curiosidades",
    images: [ayudaImg("juegos.webp")],
    steps: [
      { t: "«El pueblo en un vistazo» reúne la imagen del día, el refrán, «¿Sabías que…?», el quiz, la clasificación y las encuestas.", i: "ri-gamepad-line" },
      { t: "La «Imagen del día» muestra una foto distinta de Ciria; en móvil se oculta para dejar sitio al resto de contenidos.", i: "ri-image-line" },
      { t: "El «Refrán del día» y «¿Sabías que…?» tienen un botón «Escuchar» arriba, junto al título: pulsa para oír, «Pausar» para parar y «Continuar» para seguir.", i: "ri-volume-up-line" },
      { t: "Con «Jugar al Quiz» pones a prueba lo que sabes: Fácil (lugares y servicios actuales), Medio (información de la villa) y Difícil (historia, documentos y fechas). Cada acierto vale 1, 2 o 3 puntos según el nivel y cada fallo resta 1; la clasificación muestra una fila por jugador.", i: "ri-questionnaire-line" },
      { t: "Las encuestas se votan en una ventana y requieren sesión; en la portada solo se ven los resultados.", i: "ri-bar-chart-2-line" },
    ],
  },
  {
    id: "destacados",
    icon: "ri-slideshow-line",
    title: "Lugares destacados",
    images: [ayudaImg("destacados.webp")],
    steps: [
      { t: "«Lugares Destacados» es un carrusel con una selección de rincones del pueblo.", i: "ri-image-2-line" },
      { t: "Cambia de imagen con las flechas ‹ › o los puntos de abajo (también gira solo).", i: "ri-arrow-left-right-line" },
      { t: "Pulsa una imagen para verla a pantalla completa (requiere sesión).", i: "ri-fullscreen-line" },
    ],
  },
  {
    id: "galeria",
    icon: "ri-image-line",
    title: "Galería de fotos y vídeos",
    images: [ayudaImg("galeria.webp"), ayudaImg("galeria-subcategorias.webp"), ayudaImg("galeria-zoom.webp")],
    steps: [
      { t: "Entra en «Galería» desde el menú, el botón de la portada o la dirección /galeria.", i: "ri-image-2-line" },
      { t: "Verás todas las categorías: calles, paisajes, fiestas, fotos antiguas, servicios, rincones, vídeos y eventos realizados.", i: "ri-gallery-line" },
      { t: "Pulsa «Ver más» en una categoría; si tiene subcategorías, elige una para ver solo sus fotos.", i: "ri-folder-open-line" },
      { t: "Pulsa una foto para verla a pantalla completa. Las flechas recorren únicamente las fotos de esa subcategoría; puedes ampliar con los botones +/−, la rueda del ratón o pellizcando, y arrastrar para moverte. También puedes dar «Me gusta», compartir o reportar.", i: "ri-zoom-in-line" },
      { t: "Cada foto tiene un corazón para «Me gusta»; hace falta iniciar sesión.", i: "ri-heart-line" },
    ],
  },
  {
    id: "mapa",
    icon: "ri-map-2-line",
    title: "Mapa y enlaces de interés",
    images: [ayudaImg("mapa.webp"), ayudaImg("mapa-movil.webp")],
    steps: [
      { t: "En el menú móvil se llama «Enlaces de interés»; en escritorio, «Mapa». Muestra los puntos de interés del pueblo.", i: "ri-map-pin-line" },
      { t: "En móvil verás el mapa interactivo de Google y, debajo, la lista de puntos con el botón «Cómo llegar».", i: "ri-road-map-line" },
      { t: "Pulsa un punto para centrarlo y ver su información.", i: "ri-information-line" },
      { t: "Con «Explora Ciria en 360°» cambias entre el mapa y la vista 360; el botón pasa a «Mapa interactivo» para volver.", i: "ri-road-map-line" },
    ],
  },
  {
    id: "informacion",
    icon: "ri-book-open-line",
    title: "Información del pueblo",
    images: [ayudaImg("informacion.webp")],
    steps: [
      { t: "Historia, arquitectura tradicional y gastronomía, en tarjetas.", i: "ri-book-2-line" },
      { t: "Pulsa «Leer más» para ver el detalle completo.", i: "ri-article-line" },
      { t: "Dentro del detalle, «Leer en voz alta» reproduce el texto; puedes pausar y continuar.", i: "ri-volume-up-line" },
      { t: "La tarjeta de Archivos históricos enlaza con los documentos antiguos.", i: "ri-archive-2-line" },
    ],
  },
  {
    id: "archivos-historicos",
    icon: "ri-archive-2-line",
    title: "Archivos históricos",
    images: [ayudaImg("archivos-historicos.webp"), ayudaImg("archivos-escuchar.webp")],
    steps: [
      { t: "Biblioteca digital: Catastro de Ensenada (1752), Madoz (1847), cartografía (53 hojas), manuscritos de PARES (1492-1791), impresos y un índice onomástico buscable.", i: "ri-archive-2-line" },
      { t: "Filtra por categoría o periodo y pulsa una tarjeta para abrir el visor con la imagen y la transcripción.", i: "ri-filter-line" },
      { t: "Cambia entre «Transcripción semidiplomática» y «Lectura moderna»; usa el buscador, el zoom y la pantalla completa.", i: "ri-search-line" },
      { t: "El botón «Escuchar» lee la transcripción o la lectura moderna; al pulsarlo de nuevo se pausa y después continúa.", i: "ri-volume-up-line" },
      { t: "Descarga el PDF original, el de lectura moderna o imprime desde el visor.", i: "ri-download-line" },
    ],
  },
  {
    id: "actividades",
    icon: "ri-walk-line",
    title: "Qué hacer en Ciria",
    images: [ayudaImg("actividades.webp")],
    steps: [
      { t: "Elige un filtro (Todos, Senderismo, Gastronomía, Cultura…) para ver las actividades.", i: "ri-filter-3-line" },
      { t: "Pulsa «Leer más» en una tarjeta para ver la descripción completa, la dificultad y la temporada.", i: "ri-article-line" },
      { t: "Vuelve a pulsar el mismo filtro para ocultar las actividades.", i: "ri-arrow-up-down-line" },
    ],
  },
  {
    id: "login",
    icon: "ri-lock-password-line",
    title: "Entrar y recuperar la contraseña",
    images: [ayudaImg("login.webp")],
    steps: [
      { t: "En «Entrar» puedes usar email/contraseña, Google/GitHub o un enlace mágico por correo.", i: "ri-login-circle-line" },
      { t: "¿Olvidaste la contraseña? Pulsa el enlace y te enviamos un correo para crear una nueva.", i: "ri-mail-lock-line" },
      { t: "Mantén pulsado el ojo para ver la contraseña mientras la escribes.", i: "ri-eye-line" },
    ],
  },
  {
    id: "cuenta",
    icon: "ri-user-3-line",
    title: "Mi perfil y mi cuenta",
    images: [ayudaImg("perfil.webp")],
    steps: [
      { t: "En «Mi perfil» puedes abrir «Datos personales», «Cambiar contraseña», «Avisos por email», «Notificaciones push» y «Eliminar mi cuenta».", i: "ri-user-settings-line" },
      { t: "Edita tus datos y guarda; las secciones se pliegan y despliegan al pulsarlas.", i: "ri-edit-line" },
      { t: "Elige qué avisos quieres recibir por email y activa o desactiva las notificaciones push.", i: "ri-notification-3-line" },
    ],
  },
  {
    id: "cerrar-cuenta",
    icon: "ri-user-unfollow-line",
    title: "Cerrar cuenta",
    images: [ayudaImg("cerrar-cuenta.webp")],
    steps: [
      { t: "Si quieres darte de baja, entra en «Mi perfil» y abre «Eliminar mi cuenta».", i: "ri-user-settings-line" },
      { t: "Confirma el aviso: tu cuenta se elimina y tu contenido queda como «Usuario eliminado».", i: "ri-delete-bin-line" },
      { t: "Te enviamos un correo de despedida.", i: "ri-mail-send-line" },
    ],
  },
  {
    id: "eventos",
    icon: "ri-calendar-check-line",
    title: "AppKedamos (Eventos)",
    images: [ayudaImg("eventos.webp"), ayudaImg("evento-detalle.webp")],
    steps: [
      { t: "Abre «Eventos» en el menú: se ven los próximos y los pasados sin necesidad de cuenta.", i: "ri-calendar-event-line" },
      { t: "Pulsa un evento para ver su ficha: fecha, lugar, precio, descripción y quién lo organiza.", i: "ri-file-list-3-line" },
      { t: "Con sesión, pulsa «Inscribirme» para apuntarte (con confeti de confirmación).", i: "ri-user-add-line" },
      { t: "Si el aforo está lleno, puedes apuntarte a la lista de espera; te avisamos si se libera plaza.", i: "ri-time-line" },
      { t: "Tras inscribirte, marca «Voy con más gente» y añade acompañantes (un nombre por línea); cuentan para el aforo y solo tú los editas.", i: "ri-group-line" },
      { t: "Para crear un evento, pulsa «Crear evento»: nombre, descripción, tipo, precio, fecha y hora, aforo (opcional) e icono.", i: "ri-add-circle-line" },
    ],
  },
  {
    id: "loteria",
    icon: "ri-gift-line",
    title: "Loterías",
    images: [ayudaImg("loteria.webp")],
    steps: [
      { t: "En «Lotería» están las participaciones que ofrecen los vecinos, con el número que se juega.", i: "ri-gift-line" },
      { t: "Para apuntarte, pulsa «Solicitar» bajo una oferta y pon tu nombre, referencia y nº de participaciones.", i: "ri-ticket-2-line" },
      { t: "Para ofrecer tus números, pulsa «Ofrecer números»: título, número del décimo, participaciones, fecha límite y forma de pago.", i: "ri-add-box-line" },
      { t: "Quien organiza confirmará el pago. La web no vende lotería ni recoge dinero.", i: "ri-shield-check-line" },
    ],
  },
  {
    id: "comunidad",
    icon: "ri-whatsapp-line",
    title: "Grupos de WhatsApp",
    images: [ayudaImg("comunidad.webp")],
    steps: [
      { t: "En «Comunidad» están los grupos y canales de WhatsApp con botón «Unirse».", i: "ri-whatsapp-line" },
      { t: "Las redes sociales (Facebook, Instagram y YouTube) están en «Más opciones» del menú móvil y en el pie de página.", i: "ri-share-line" },
    ],
  },
  {
    id: "sugerencias",
    icon: "ri-lightbulb-line",
    title: "Buzón de sugerencias",
    images: [ayudaImg("sugerencias.webp")],
    steps: [
      { t: "Cuéntanos qué mejorar: propuestas, errores o dudas (sin registro).", i: "ri-mail-send-line" },
      { t: "Se abre desde el menú Comunidad, el pie de página o el botón de la portada; nos llega por correo.", i: "ri-inbox-line" },
    ],
  },
  {
    id: "mis-reservas",
    icon: "ri-bookmark-line",
    title: "Mis reservas",
    images: [ayudaImg("mis-reservas.webp")],
    steps: [
      { t: "En «Mis reservas» (menú de usuario) ves tus inscripciones a eventos.", i: "ri-bookmark-line" },
      { t: "Aparecen también los acompañantes que hayas añadido.", i: "ri-group-line" },
      { t: "Puedes cancelar tu inscripción cuando quieras.", i: "ri-close-circle-line" },
    ],
  },
  {
    id: "mis-loterias",
    icon: "ri-ticket-2-line",
    title: "Mis loterías (estado e historial)",
    images: [ayudaImg("mis-loterias.webp")],
    steps: [
      { t: "En el menú de usuario, «Mis loterías» muestra lo que has solicitado.", i: "ri-list-check-2" },
      { t: "Ves cuántas participaciones, el importe y si están «Pagado» o «Pendiente».", i: "ri-price-tag-3-line" },
      { t: "La pestaña «Historial» guarda todas las compradas, desde siempre.", i: "ri-history-line" },
    ],
  },
  {
    id: "ayuda",
    icon: "ri-question-line",
    title: "Ayuda y novedades",
    images: [ayudaImg("ayuda.webp")],
    steps: [
      { t: "Esta página reúne el «Manual de uso», la «Guía» de cada sección y las «Novedades».", i: "ri-book-open-line" },
      { t: "Usa el buscador para encontrar un paso, una sección o un cambio por su texto.", i: "ri-search-line" },
      { t: "El botón «Novedades» abre el registro de cambios con su fecha.", i: "ri-megaphone-line" },
    ],
  },
];
