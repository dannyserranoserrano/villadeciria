// Configuración de categorías de actividades (colores como el original)
const CATEGORY_CONFIG = {
  senderismo: { bg: "bg-emerald-100", text: "text-emerald-800", label: "Senderismo" },
  gastronomia: { bg: "bg-orange-100", text: "text-orange-800", label: "Gastronomía" },
  cultura: { bg: "bg-purple-100", text: "text-purple-800", label: "Cultura" },
  festividades: { bg: "bg-red-100", text: "text-red-800", label: "Festividades" },
};

export const FILTER_LABELS = {
  all: "Todos",
  senderismo: "Senderismo",
  gastronomia: "Gastronomía",
  cultura: "Cultura",
  festividades: "Festividades",
};

export function categoryOf(type) {
  return CATEGORY_CONFIG[type] || { bg: "bg-gray-100", text: "text-gray-800", label: type };
}

// Tarjetas de la Galería Multimedia de la portada (como el original)
export const GALLERY_CARDS = [
  {
    key: "calles",
    title: "Calles Empinadas",
    text: "Recorre las antiguas calles con sus características subidas.",
    image: "https://villadeciria.com/media-img/site/images/Calles/IMG_1015.webp",
    objectTop: true,
  },
  {
    key: "paisajes",
    title: "Paisajes Naturales",
    text: "Entornos naturales de extraordinaria belleza que rodean la villa.",
    image: "https://villadeciria.com/media-img/site/images/Paisajes/DSC_0257.webp",
    objectTop: true,
  },
  {
    key: "festividades",
    title: "Festividades Locales",
    text: "Fiestas y tradiciones que celebramos cada año con entusiasmo.",
    image:
      "https://villadeciria.com/media-img/site/images/Festividades/SemanaSanta/IMG_20250420_115930.webp",
    objectTop: true,
  },
];

export const VIDEO_CARD = {
  title: "Vídeos",
  text: "Momentos y paisajes de Ciria en movimiento.",
  image: "https://villadeciria.com/media-img/site/images/Aereas/DJI_0864.webp",
};

// Catálogo de iconos representativos (Remixicon) para eventos, tipos de
// actividad, notas/sugerencias y grupos. Todos deben existir en la versión
// de Remixicon que carga la web (CDN v4.5.0).
export const SITE_ICONS = [
  // General
  "ri-calendar-event-line",
  "ri-calendar-2-line",
  "ri-map-pin-line",
  "ri-map-2-line",
  "ri-road-map-line",
  "ri-compass-3-line",
  "ri-book-2-line",
  "ri-file-list-3-line",
  "ri-megaphone-line",
  "ri-lightbulb-line",
  "ri-star-line",
  "ri-heart-3-line",
  "ri-flag-2-line",
  "ri-ticket-2-line",
  "ri-gift-line",
  // Naturaleza y aire libre
  "ri-walk-line",
  "ri-footprint-line",
  "ri-run-line",
  "ri-bike-line",
  "ri-riding-line",
  "ri-tree-line",
  "ri-leaf-line",
  "ri-plant-line",
  "ri-seedling-line",
  "ri-sun-line",
  "ri-moon-line",
  "ri-cloud-line",
  "ri-water-flash-line",
  "ri-fire-line",
  // Deporte
  "ri-football-line",
  "ri-basketball-line",
  "ri-ping-pong-line",
  "ri-billiards-line",
  "ri-boxing-line",
  // Comida y bebida
  "ri-restaurant-line",
  "ri-goblet-line",
  "ri-goblet-2-line",
  "ri-cup-line",
  "ri-drinks-line",
  "ri-cake-3-line",
  "ri-cake-2-line",
  "ri-bread-line",
  // Cultura y fiesta
  "ri-music-2-line",
  "ri-music-line",
  "ri-mic-line",
  "ri-movie-line",
  "ri-quill-pen-line",
  "ri-palette-line",
  "ri-brush-line",
  "ri-ancient-gate-line",
  "ri-building-4-line",
  "ri-sparkling-line",
  "ri-emotion-happy-line",
  // Personas
  "ri-group-line",
  "ri-team-line",
  "ri-parent-line",
  "ri-hand-heart-line",
  "ri-user-star-line",
  "ri-graduation-cap-line",
  // Comercio
  "ri-store-2-line",
  "ri-shopping-bag-3-line",
  "ri-hand-coin-line",
  // Juegos
  "ri-gamepad-line",
  "ri-puzzle-line",
  "ri-questionnaire-line",
  "ri-dice-line",
  "ri-dice-2-line",
  "ri-poker-hearts-line",
  "ri-shapes-line",
  // Dinero y premios
  "ri-money-euro-circle-line",
  "ri-money-euro-box-line",
  "ri-coin-line",
  "ri-wallet-3-line",
  "ri-trophy-line",
  "ri-medal-line",
  "ri-award-line",
  "ri-vip-crown-2-line",
  // Música, orquesta y fiesta del pueblo
  "ri-mic-2-line",
  "ri-album-line",
  "ri-disc-line",
  "ri-headphone-line",
  "ri-radio-line",
  "ri-tape-line",
  "ri-equalizer-line",
  "ri-camera-line",
  "ri-video-line",
  "ri-clapperboard-line",
  "ri-community-line",
  "ri-honour-line",
  "ri-tent-line",
  "ri-ticket-line",
  "ri-cake-line",
  // Viajes
  "ri-flight-takeoff-line",
  "ri-bus-line",
  "ri-car-line",
];

export const EVENT_ICONS = SITE_ICONS;

// Iconos para las automatizaciones (identifican cada automatización en el panel).
export const AUTOMATION_ICONS = [
  "ri-robot-2-line",
  "ri-robot-3-line",
  "ri-openai-line",
  "ri-magic-line",
  "ri-instance-line",
  "ri-whatsapp-line",
  "ri-mail-send-line",
  "ri-notification-3-line",
  "ri-megaphone-line",
  "ri-calendar-schedule-line",
  "ri-calendar-event-line",
  "ri-image-line",
  "ri-gift-line",
  "ri-lightbulb-line",
  "ri-earth-line",
  "ri-instagram-line",
  "ri-facebook-fill",
  "ri-pulse-line",
];
