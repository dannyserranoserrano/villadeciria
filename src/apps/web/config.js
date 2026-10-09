// Configuración de categorías de actividades (colores como el original)
export const CATEGORY_CONFIG = {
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
    text: "Recorre las antiguas calles con sus características subidas",
    image: "https://pub-904123caa401424b885eabfcec0731d6.r2.dev/site/images/Calles/IMG_1015.webp",
    objectTop: true,
  },
  {
    key: "paisajes",
    title: "Paisajes Naturales",
    text: "Entornos naturales de extraordinaria belleza que rodean la villa",
    image: "https://pub-904123caa401424b885eabfcec0731d6.r2.dev/site/images/Paisajes/DSC_0257.webp",
    objectTop: true,
  },
  {
    key: "festividades",
    title: "Festividades Locales",
    text: "Fiestas y tradiciones que celebramos cada año con entusiasmo.",
    image:
      "https://pub-904123caa401424b885eabfcec0731d6.r2.dev/site/images/Festividades/SemanaSanta/IMG_20250420_115930.webp",
    objectTop: true,
  },
];

export const VIDEO_CARD = {
  title: "Videos",
  text: "Momentos y paisajes de Ciria en movimiento",
  image: "https://pub-904123caa401424b885eabfcec0731d6.r2.dev/site/images/Aereas/DJI_0864.webp",
};

export const R2 = "https://pub-904123caa401424b885eabfcec0731d6.r2.dev";

// Iconos representativos para los eventos (Remixicon)
export const EVENT_ICONS = [
  "ri-calendar-event-line",
  "ri-map-pin-line",
  "ri-walk-line",
  "ri-footprint-line",
  "ri-bike-line",
  "ri-road-map-line",
  "ri-restaurant-line",
  "ri-goblet-line",
  "ri-bread-line",
  "ri-music-2-line",
  "ri-fire-line",
  "ri-balloon-line",
  "ri-basketball-line",
  "ri-football-line",
  "ri-boxing-line",
  "ri-book-2-line",
  "ri-museum-line",
  "ri-tree-line",
  "ri-leaf-line",
  "ri-water-flash-line",
  "ri-heart-3-line",
  "ri-star-line",
  "ri-camera-line",
  "ri-moon-line",
];
