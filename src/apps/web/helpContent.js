// Contenido de la sección de ayuda: guía de cada parte de la web y AppKedamos,
// y registro de novedades (con fecha).

export const HELP_SECTIONS = [
  {
    icon: "ri-home-5-line",
    title: "Portada",
    to: "/",
    text: "Resumen del pueblo: tiempo, estadísticas (eventos, fotos y miembros), cuenta atrás del próximo evento, destacados, galería, mapa, información, servicios, actividades y juegos y curiosidades.",
  },
  {
    icon: "ri-image-2-line",
    title: "Galería",
    to: "/#galeria",
    text: "Fotos del pueblo organizadas por categorías y subcategorías, vídeos de YouTube y recuerdos de los eventos realizados. En la portada se recorren en carrusel.",
  },
  {
    icon: "ri-map-2-line",
    title: "Mapa",
    to: "/#mapa",
    text: "Mapa con los puntos de interés (castillo, iglesia, fuentes, parajes…) y un botón para explorar Ciria en 360°.",
  },
  {
    icon: "ri-book-open-line",
    title: "Información",
    to: "/#informacion",
    text: "Historia, arquitectura tradicional y gastronomía de la villa, con detalle al pulsar «Leer más».",
  },
  {
    icon: "ri-service-line",
    title: "Servicios",
    to: "/#servicios",
    text: "Centro de salud, farmacias y comercios de los pueblos cercanos (Ólvega, Borobia, Ágreda…).",
  },
  {
    icon: "ri-calendar-event-line",
    title: "Actividades y Eventos",
    to: "/#actividades",
    text: "Elige una categoría (Todos, Senderismo, Festividades, Cultura…) para ver las actividades y fiestas disponibles.",
  },
  {
    icon: "ri-calendar-2-line",
    title: "Calendario",
    to: "/calendario",
    text: "Vista mensual de los próximos eventos (los días con eventos se marcan) y listado de fiestas y tradiciones.",
  },
  {
    icon: "ri-whatsapp-line",
    title: "Comunidad",
    to: "/comunidad",
    text: "Grupos y canales de WhatsApp del pueblo, con botón para unirte.",
  },
  {
    icon: "ri-chat-3-line",
    title: "Chat",
    to: "/chat",
    text: "Sala de la comunidad en tiempo real (requiere sesión). Cada uno puede borrar sus mensajes; los administradores moderan los irrespetuosos.",
  },
  {
    icon: "ri-bar-chart-2-line",
    title: "Encuestas",
    to: "/encuestas",
    text: "Vota sobre las cosas del pueblo (requiere sesión) y cambia tu voto cuando quieras. Si hay varias, se recorren en carrusel.",
  },
  {
    icon: "ri-earth-line",
    title: "Vecinos por el mundo",
    to: "/vecinos",
    text: "Un muro de mensajes de cirianos y amigos repartidos por el mundo, agrupados por país.",
  },
  {
    icon: "ri-gift-line",
    title: "Lotería",
    to: "/loteria",
    text: "Ofertas de participaciones que ofrecen los vecinos y apuntes. La web no vende lotería ni recoge dinero: es solo un punto de contacto.",
  },
  {
    icon: "ri-calendar-check-line",
    title: "AppKedamos (eventos)",
    to: "/eventos",
    text: "Crea eventos y quedadas, apúntate en un clic, consulta tus reservas y comparte por WhatsApp. Requiere iniciar sesión.",
  },
  {
    icon: "ri-user-3-line",
    title: "Mi perfil",
    to: "/perfil",
    text: "Tus datos, cambio de contraseña y preferencias de avisos por email y notificaciones push, en secciones plegables.",
  },
  {
    icon: "ri-robot-line",
    title: "Asistente IA",
    to: null,
    text: "El botón de chat flotante responde preguntas sobre el pueblo (historia, rutas, gastronomía, servicios…) usando el contenido de la web.",
  },
];

export const CHANGELOG = [
  {
    date: "2026-10-11",
    items: [
      "Lotería: el método de pago lo elige quien publica la oferta y el oferente recibe un resumen diario por email.",
      "Aviso legal de lotería y pagos: la web no recoge dinero.",
      "Chat: moderación de mensajes irrespetuosos por admin/propietario y borrado en tiempo real.",
      "Calendario de próximos eventos y fiestas.",
      "Encuestas en carrusel y posibilidad de cambiar el voto.",
      "Juegos y curiosidades en modal (quiz con más preguntas y encuestas) y «¿Sabías que…?».",
      "Refranes del día ampliados (campo, tiempo y trabajo) y uno distinto cada día.",
      "Estadísticas y próximo evento enlazados a sus secciones.",
      "Vecinos por el mundo: muro de mensajes por país (sin coordenadas).",
      "Mostrar la contraseña al mantener pulsado el icono del ojo.",
      "Enlace de pago opcional (Bizum del banco, Revolut…) sin exponer datos.",
      "Galería multimedia en carrusel y actividades que se muestran al elegir filtro.",
      "Mejoras de modo oscuro, tipografía unificada y espaciado móvil.",
      "Sección de ayuda y novedades.",
    ],
  },
  {
    date: "2026-10-10",
    items: [
      "Roles (usuario/admin/propietario), métodos de pago y lotería.",
      "Chat de la comunidad en tiempo real y notificaciones push (PWA).",
      "Migraciones de base de datos versionadas.",
      "Asistente IA (RAG) y avisos automáticos por email.",
    ],
  },
];
