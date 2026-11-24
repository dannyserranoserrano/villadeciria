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
    images: [ayudaImg("1792336235331-f1ac7c659cd2.webp")],
    steps: [
      { t: "Entra en la web: la portada reúne el tiempo, los eventos, la galería, el mapa y más.", i: "ri-home-5-line" },
      { t: "Para participar (eventos, lotería…) necesitas cuenta: pulsa «Entrar» o «Registrarse».", i: "ri-login-box-line" },
      { t: "Puedes entrar con email y contraseña, con Google/GitHub o con un enlace mágico por correo.", i: "ri-google-fill" },
      { t: "Arriba tienes el menú: destaca AppKedamos (eventos) y, si eres admin, «Panel de control».", i: "ri-menu-line" },
    ],
  },
  {
    id: "asistente-ia",
    icon: "ri-robot-2-line",
    title: "Asistente IA",
    images: [ayudaImg("1792336228682-a72029878635.webp")],
    steps: [
      { t: "Abre el asistente con el botón flotante (abajo a la derecha) o desde la portada.", i: "ri-chat-3-line" },
      { t: "Pregúntale lo que quieras del pueblo: historia, rutas, gastronomía, monumentos o fiestas.", i: "ri-question-answer-line" },
      { t: "Responde al momento y puedes seguir la conversación; no hace falta cuenta.", i: "ri-magic-line" },
    ],
  },
  {
    id: "panel-informativo",
    icon: "ri-dashboard-line",
    title: "Panel informativo",
    images: [ayudaImg("1792336236661-ec44cc879fb6.webp")],
    steps: [
      { t: "La portada reúne en cuadros lo esencial: el próximo evento con cuenta atrás, las fotos, los miembros y el calendario del mes.", i: "ri-calendar-event-line" },
      { t: "Otros cuadros muestran el cartel de fiestas o consejos («¿Qué puedo hacer?»).", i: "ri-lightbulb-line" },
      { t: "Pulsa cualquier cuadro para ir a su sección.", i: "ri-external-link-line" },
    ],
  },
  {
    id: "calendario",
    icon: "ri-calendar-2-line",
    title: "Calendario de eventos y fiestas",
    images: [ayudaImg("calendario.jpg")],
    steps: [
      { t: "El «Calendario» marca los días con eventos del mes.", i: "ri-calendar-line" },
      { t: "Pulsa un día para ver el detalle; hay buscador de eventos por nombre.", i: "ri-search-line" },
      { t: "Abajo verás la agenda del mes con la hora de cada evento; cambia de mes para ver otros.", i: "ri-time-line" },
    ],
  },
  {
    id: "juegos",
    icon: "ri-gamepad-line",
    title: "Juegos y curiosidades",
    images: [ayudaImg("1792336238110-c0c122f651ce.webp")],
    steps: [
      { t: "En la portada, «Juegos y curiosidades» reúne el entretenimiento diario del pueblo.", i: "ri-gamepad-line" },
      { t: "«Imagen del día» muestra cada día una foto distinta de Ciria.", i: "ri-image-line" },
      { t: "«Refrán del día» trae un dicho popular y «¿Sabías que…?» una curiosidad del pueblo.", i: "ri-book-2-line" },
      { t: "Con «Jugar al quiz» pones a prueba lo que sabes (tres niveles: Fácil, Medio, Difícil) y con «Ver encuestas» votas.", i: "ri-questionnaire-line" },
    ],
  },
  {
    id: "destacados",
    icon: "ri-slideshow-line",
    title: "Lugares destacados",
    images: [ayudaImg("1792347374397-5a2a8201e67f.webp")],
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
    images: [ayudaImg("galeria.jpg")],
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
    images: [ayudaImg("1792337883007-237c98448f86.webp")],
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
    images: [ayudaImg("informacion.jpg")],
    steps: [
      { t: "Historia, arquitectura tradicional y gastronomía, en tarjetas.", i: "ri-book-2-line" },
      { t: "Pulsa «Leer más» para ver el detalle completo.", i: "ri-article-line" },
    ],
  },
  {
    id: "archivos-historicos",
    icon: "ri-archive-2-line",
    title: "Archivos históricos",
    images: [ayudaImg("1792337881687-d4bf9793c5fd.webp")],
    steps: [
      { t: "Biblioteca digital: Catastro de Ensenada (1752), Madoz (1847), cartografía (53 hojas), manuscritos de PARES (1492-1791), impresos y un índice onomástico buscable.", i: "ri-archive-2-line" },
      { t: "Filtra por categoría o periodo, pulsa una tarjeta para abrir el visor (imagen + transcripción).", i: "ri-filter-line" },
      { t: "Usa el buscador para encontrar páginas con un texto; en pantalla completa, arrastra para desplazarte y usa el zoom.", i: "ri-search-line" },
      { t: "Descarga el PDF original o imprime desde el visor.", i: "ri-download-line" },
    ],
  },
  {
    id: "servicios",
    icon: "ri-service-line",
    title: "Servicios Cercanos",
    images: [ayudaImg("1792337881687-d4bf9793c5fd.webp")],
    steps: [
      { t: "Centro de salud, farmacias y comercios de los pueblos cercanos.", i: "ri-hospital-line" },
      { t: "En el móvil puedes pulsar el teléfono para llamar directamente.", i: "ri-phone-line" },
    ],
  },
  {
    id: "actividades",
    icon: "ri-walk-line",
    title: "Qué hacer en Ciria",
    images: [ayudaImg("1792336242587-a5052c33df25.webp")],
    steps: [
      { t: "Elige un filtro (Todos, Senderismo, Gastronomía, Cultura…) para ver las actividades.", i: "ri-filter-3-line" },
      { t: "Vuelve a pulsar el filtro para ocultarlas.", i: "ri-arrow-up-down-line" },
    ],
  },
  {
    id: "login",
    icon: "ri-lock-password-line",
    title: "Entrar y recuperar la contraseña",
    images: [ayudaImg("1792337423307-b97e59d5a3e2.webp")],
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
    images: [ayudaImg("1792337424698-915389c19835.webp")],
    steps: [
      { t: "En «Mi perfil» editas tus datos y cambias la contraseña.", i: "ri-user-settings-line" },
      { t: "Elige qué avisos quieres recibir (email y notificaciones push), en secciones plegables.", i: "ri-notification-3-line" },
    ],
  },
  {
    id: "cerrar-cuenta",
    icon: "ri-user-unfollow-line",
    title: "Cerrar cuenta",
    images: [ayudaImg("1792347375498-883241fdd6c5.webp")],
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
    images: [
      ayudaImg("1792346905942-e7cbd91fbd15.webp"),
      ayudaImg("1792336227296-5385197d99c5.webp"),
      ayudaImg("1792336240245-de65b5b072ec.webp"),
    ],
    steps: [
      { t: "Abre «Eventos» en el menú: se ven los próximos y los pasados (sin necesidad de cuenta).", i: "ri-calendar-event-line" },
      { t: "Pulsa un evento para ver su ficha: fecha, lugar, precio y quién lo organiza.", i: "ri-file-list-3-line" },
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
    images: [
      ayudaImg("1792336241492-20d9a9bccf10.webp"),
      ayudaImg("1792336231074-97764fdcfc13.webp"),
    ],
    steps: [
      { t: "En «Lotería» están las participaciones que ofrecen los vecinos, con el número que se juega.", i: "ri-gift-line" },
      { t: "Para apuntarte, pulsa «Solicitar» bajo una oferta y pon tu nombre, referencia y nº de participaciones.", i: "ri-ticket-2-line" },
      { t: "Para ofrecer tus números, pulsa «Ofrecer números»: nombre, nº del décimo, participaciones, fecha límite y forma de pago.", i: "ri-add-box-line" },
      { t: "Quien organiza confirmará el pago. La web no vende lotería ni recoge dinero.", i: "ri-shield-check-line" },
    ],
  },
  {
    id: "comunidad",
    icon: "ri-whatsapp-line",
    title: "Grupos de WhatsApp",
    images: [ayudaImg("comunidad.jpg")],
    steps: [
      { t: "En «Comunidad» están los grupos y canales (WhatsApp) con botón «Unirse».", i: "ri-whatsapp-line" },
      { t: "También tienes los enlaces a las redes sociales (Facebook, Instagram, YouTube).", i: "ri-share-line" },
    ],
  },
  {
    id: "sugerencias",
    icon: "ri-lightbulb-line",
    title: "Buzón de sugerencias",
    images: [ayudaImg("1792336229911-0516c2c78070.webp")],
    steps: [
      { t: "Cuéntanos qué mejorar: propuestas, errores o dudas (sin registro).", i: "ri-mail-send-line" },
      { t: "Nos llega directamente por correo y lo leemos con gusto.", i: "ri-inbox-line" },
    ],
  },
  {
    id: "mis-reservas",
    icon: "ri-bookmark-line",
    title: "Mis reservas",
    images: [ayudaImg("1792347376507-49242226c3b6.webp")],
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
    images: [ayudaImg("1792336239286-00841666a4c7.webp")],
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
    images: [ayudaImg("1792336355766-1b69988abf8a.webp")],
    steps: [
      { t: "Esta misma página reúne el manual paso a paso y la guía de cada sección.", i: "ri-book-open-line" },
      { t: "El botón «Ver novedades» abre el registro de cambios con su fecha.", i: "ri-megaphone-line" },
    ],
  },
];
