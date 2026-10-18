// Manual de uso paso a paso de la web y AppKedamos.
// - `icon`  → icono de la sección (Remixicon)
// - `image` → captura de la sección. `ayudaImg(f)` sirve capturas subidas a la
//   categoría «Ayuda» de la galería (R2); el resto son estáticas de
//   public/help/<seccion>.jpg (generadas con scripts/capturas-ayuda.mjs).
// - cada paso: { t: "texto", i: "icono" }
const ayudaImg = (f) => `https://villadeciria.com/media-img/uploads/ayuda/${f}`;

export const MANUAL = [
  {
    id: "primeros-pasos",
    icon: "ri-home-5-line",
    title: "Primeros pasos",
    image: ayudaImg("1792336235331-f1ac7c659cd2.webp"),
    steps: [
      { t: "Entra en la web: la portada reúne el tiempo, los eventos, la galería, el mapa y más.", i: "ri-home-5-line" },
      { t: "Para participar (eventos, lotería, chat…) necesitas cuenta: pulsa «Entrar» o «Registrarse».", i: "ri-login-box-line" },
      { t: "Puedes entrar con email y contraseña, con Google/GitHub o con un enlace mágico por correo.", i: "ri-google-fill" },
      { t: "Arriba tienes el menú: destaca AppKedamos (eventos) y, si eres admin, «Panel de control».", i: "ri-menu-line" },
    ],
  },
  {
    id: "eventos",
    icon: "ri-calendar-check-line",
    title: "Ver los eventos (AppKedamos)",
    image: ayudaImg("1792336236661-ec44cc879fb6.webp"),
    steps: [
      { t: "Abre «Eventos» en el menú: se ven los próximos y los pasados (sin necesidad de cuenta).", i: "ri-calendar-event-line" },
      { t: "Pulsa un evento para ver su ficha: fecha, lugar, precio y quién lo organiza.", i: "ri-file-list-3-line" },
      { t: "Con sesión, pulsa «Inscribirme» para apuntarte (con confeti de confirmación).", i: "ri-user-add-line" },
      { t: "Si el aforo está lleno, puedes apuntarte a la lista de espera; te avisamos si se libera plaza.", i: "ri-time-line" },
    ],
  },
  {
    id: "crear-evento",
    icon: "ri-add-circle-line",
    title: "Crear un evento en AppKedamos",
    image: ayudaImg("1792336240245-de65b5b072ec.webp"),
    steps: [
      { t: "Con sesión, en AppKedamos pulsa «Crear evento» para abrir el formulario.", i: "ri-add-circle-line" },
      { t: "Escribe el nombre y la descripción del evento.", i: "ri-edit-line" },
      { t: "Marca «Permitir inscripción» si la gente puede apuntarse; desmárcala si es solo informativo.", i: "ri-checkbox-circle-line" },
      { t: "Elige el tipo de actividad, el precio y la fecha y hora; el fin de inscripciones es opcional.", i: "ri-calendar-line" },
      { t: "Indica el aforo (vacío = sin límite), elige un icono y pulsa «Crear evento».", i: "ri-group-line" },
    ],
  },
  {
    id: "acompanantes",
    icon: "ri-group-line",
    title: "Apuntar a más gente",
    image: ayudaImg("1792336227296-5385197d99c5.webp"),
    steps: [
      { t: "Tras inscribirte, en la ficha del evento marca «Voy con más gente».", i: "ri-checkbox-circle-line" },
      { t: "Escribe un nombre por línea y pulsa «Guardar acompañantes».", i: "ri-edit-line" },
      { t: "Los acompañantes cuentan para el aforo y solo tú los editas.", i: "ri-lock-line" },
      { t: "En «Mis reservas» ves tus inscripciones y sus acompañantes; puedes cancelar cuando quieras.", i: "ri-bookmark-line" },
    ],
  },
  {
    id: "loteria",
    icon: "ri-gift-line",
    title: "Lotería: pedir participaciones",
    image: ayudaImg("1792336241492-20d9a9bccf10.webp"),
    steps: [
      { t: "En la portada, cuando hay números publicados, aparecen con un botón «Solicitar».", i: "ri-hashtag" },
      { t: "Pulsa «Solicitar»: se abre una ventana para poner tu nombre, referencia y nº de participaciones.", i: "ri-ticket-2-line" },
      { t: "Quien organiza el número recibirá tu solicitud y confirmará el pago.", i: "ri-notification-3-line" },
      { t: "La web no vende lotería ni recoge dinero: es un punto de contacto entre particulares.", i: "ri-shield-check-line" },
    ],
  },
  {
    id: "crear-oferta-loteria",
    icon: "ri-add-box-line",
    title: "Lotería: ofrecer números",
    image: ayudaImg("1792336231074-97764fdcfc13.webp"),
    steps: [
      { t: "En «Lotería», pulsa «Ofrecer números» para abrir el formulario de una oferta nueva.", i: "ri-add-box-line" },
      { t: "Pon un nombre (p. ej. «Lotería de Navidad») y el número del décimo.", i: "ri-hashtag" },
      { t: "Indica cuántas participaciones ofreces y la fecha límite de solicitud.", i: "ri-ticket-2-line" },
      { t: "Elige la forma de pago (Bizum, transferencia…) y añade tus datos de pago (solo los ve quien se apunta).", i: "ri-bank-card-line" },
      { t: "Pulsa «Publicar oferta»: los vecinos ya podrán apuntarse a tus participaciones.", i: "ri-check-line" },
    ],
  },
  {
    id: "mis-loterias",
    icon: "ri-ticket-2-line",
    title: "Mis loterías (estado e historial)",
    image: ayudaImg("1792336239286-00841666a4c7.webp"),
    steps: [
      { t: "En el menú de usuario, «Mis loterías» muestra lo que has solicitado.", i: "ri-list-check-2" },
      { t: "Ves cuántas participaciones, el importe y si están «Pagado» o «Pendiente».", i: "ri-price-tag-3-line" },
      { t: "La pestaña «Historial» guarda todas las compradas, desde siempre.", i: "ri-history-line" },
    ],
  },
  {
    id: "galeria",
    icon: "ri-image-line",
    title: "Galería de fotos y vídeos",
    image: "/help/galeria.jpg",
    steps: [
      { t: "En «Galería» las fotos van por categorías y subcategorías, y hay vídeos de YouTube.", i: "ri-image-2-line" },
      { t: "Pulsa una foto para verla a pantalla completa, con flechas, zoom y botón de compartir.", i: "ri-zoom-in-line" },
      { t: "Sobre una foto puedes «Reportar» para avisar al administrador.", i: "ri-flag-line" },
    ],
  },
  {
    id: "mapa",
    icon: "ri-map-2-line",
    title: "Mapa y puntos de interés",
    image: ayudaImg("1792336232264-2240ba4fc9a9.webp"),
    steps: [
      { t: "El «Mapa» lista los puntos de interés (castillo, iglesia, fuentes, parajes…).", i: "ri-map-pin-line" },
      { t: "Pulsa un punto para centrarlo y ver su información.", i: "ri-information-line" },
      { t: "Con el botón «Explora Ciria en 360°» recorres las calles virtualmente.", i: "ri-road-map-line" },
    ],
  },
  {
    id: "informacion",
    icon: "ri-book-open-line",
    title: "Información del pueblo",
    image: "/help/informacion.jpg",
    steps: [
      { t: "Historia, arquitectura tradicional y gastronomía, en tarjetas.", i: "ri-book-2-line" },
      { t: "Pulsa «Leer más» para ver el detalle completo.", i: "ri-article-line" },
    ],
  },
  {
    id: "servicios",
    icon: "ri-service-line",
    title: "Servicios y comercios",
    image: ayudaImg("1792336233884-63909af33bad.webp"),
    steps: [
      { t: "Centro de salud, farmacias y comercios de los pueblos cercanos.", i: "ri-hospital-line" },
      { t: "En el móvil puedes pulsar el teléfono para llamar directamente.", i: "ri-phone-line" },
    ],
  },
  {
    id: "actividades",
    icon: "ri-walk-line",
    title: "Actividades y rutas",
    image: ayudaImg("1792336242587-a5052c33df25.webp"),
    steps: [
      { t: "Elige un filtro (Todos, Senderismo, Gastronomía, Cultura…) para ver las actividades.", i: "ri-filter-3-line" },
      { t: "Vuelve a pulsar el filtro para ocultarlas.", i: "ri-arrow-up-down-line" },
    ],
  },
  {
    id: "calendario",
    icon: "ri-calendar-2-line",
    title: "Calendario de eventos y fiestas",
    image: "/help/calendario.jpg",
    steps: [
      { t: "El «Calendario» marca los días con eventos del mes.", i: "ri-calendar-line" },
      { t: "Pulsa un día para ver el detalle; hay buscador de eventos por nombre.", i: "ri-search-line" },
      { t: "Abajo aparecen las «Fiestas y tradiciones».", i: "ri-sparkling-line" },
    ],
  },
  {
    id: "comunidad",
    icon: "ri-whatsapp-line",
    title: "Comunidad y redes",
    image: "/help/comunidad.jpg",
    steps: [
      { t: "En «Comunidad» están los grupos y canales (WhatsApp) con botón «Unirse».", i: "ri-group-line" },
      { t: "También tienes los enlaces a las redes sociales (Facebook, Instagram, YouTube).", i: "ri-share-line" },
    ],
  },
  {
    id: "vecinos",
    icon: "ri-earth-line",
    title: "Vecinos por el mundo",
    image: "/help/vecinos.jpg",
    steps: [
      { t: "Un muro de saludos de cirianos y amigos por el mundo, agrupados por país.", i: "ri-earth-line" },
      { t: "Inicia sesión, escribe tu país, ciudad y saludo, y «Clávalo en el muro».", i: "ri-pushpin-2-line" },
    ],
  },
  {
    id: "juegos",
    icon: "ri-gamepad-line",
    title: "Juegos y curiosidades",
    image: ayudaImg("1792336238110-c0c122f651ce.webp"),
    steps: [
      { t: "En la portada, «Juegos y curiosidades» reúne el entretenimiento diario del pueblo.", i: "ri-gamepad-line" },
      { t: "«Imagen del día» muestra cada día una foto distinta de Ciria.", i: "ri-image-line" },
      { t: "«Refrán del día» trae un dicho popular y «¿Sabías que…?» una curiosidad del pueblo.", i: "ri-book-2-line" },
      { t: "Con «Jugar al quiz» pones a prueba lo que sabes y con «Ver encuestas» votas.", i: "ri-questionnaire-line" },
    ],
  },
  {
    id: "cuenta",
    icon: "ri-user-3-line",
    title: "Mi perfil y mi cuenta",
    image: ayudaImg("1792337424698-915389c19835.webp"),
    steps: [
      { t: "En «Mi perfil» editas tus datos y cambias la contraseña.", i: "ri-user-settings-line" },
      { t: "Elige qué avisos quieres recibir (email y notificaciones push), en secciones plegables.", i: "ri-notification-3-line" },
      { t: "Puedes eliminar tu cuenta; tu contenido se mantiene como «Usuario eliminado».", i: "ri-delete-bin-line" },
    ],
  },
  {
    id: "login",
    icon: "ri-lock-password-line",
    title: "Entrar y recuperar la contraseña",
    image: ayudaImg("1792337423307-b97e59d5a3e2.webp"),
    steps: [
      { t: "En «Entrar» puedes usar email/contraseña, Google/GitHub o un enlace mágico por correo.", i: "ri-login-circle-line" },
      { t: "¿Olvidaste la contraseña? Pulsa el enlace y te enviamos un correo para crear una nueva.", i: "ri-mail-lock-line" },
      { t: "Mantén pulsado el ojo para ver la contraseña mientras la escribes.", i: "ri-eye-line" },
    ],
  },
  {
    id: "sugerencias",
    icon: "ri-lightbulb-line",
    title: "Buzón de sugerencias",
    image: ayudaImg("1792336229911-0516c2c78070.webp"),
    steps: [
      { t: "Cuéntanos qué mejorar: propuestas, errores o dudas (sin registro).", i: "ri-mail-send-line" },
      { t: "Nos llega directamente por correo y lo leemos con gusto.", i: "ri-inbox-line" },
    ],
  },
  {
    id: "asistente-ia",
    icon: "ri-robot-2-line",
    title: "Asistente IA",
    image: ayudaImg("1792336228682-a72029878635.webp"),
    steps: [
      { t: "Abre el asistente con el botón flotante (abajo a la derecha) o desde la portada.", i: "ri-chat-3-line" },
      { t: "Pregúntale lo que quieras del pueblo: historia, rutas, gastronomía, monumentos o fiestas.", i: "ri-question-answer-line" },
      { t: "Responde al momento y puedes seguir la conversación; no hace falta cuenta.", i: "ri-magic-line" },
    ],
  },
  {
    id: "ayuda",
    icon: "ri-question-line",
    title: "Ayuda y novedades",
    image: ayudaImg("1792336355766-1b69988abf8a.webp"),
    steps: [
      { t: "Esta misma página reúne el manual paso a paso y la guía de cada sección.", i: "ri-book-open-line" },
      { t: "El botón «Ver novedades» abre el registro de cambios con su fecha.", i: "ri-megaphone-line" },
    ],
  },
];
