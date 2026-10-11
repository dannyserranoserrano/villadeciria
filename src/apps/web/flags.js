// Banderas para los países más habituales (por nombre en español/inglés).
const FLAGS = {
  "españa": "🇪🇸", espana: "🇪🇸", spain: "🇪🇸",
  francia: "🇫🇷", france: "🇫🇷",
  alemania: "🇩🇪", germany: "🇩🇪",
  italia: "🇮🇹", italy: "🇮🇹",
  "reino unido": "🇬🇧", inglaterra: "🇬🇧", "united kingdom": "🇬🇧",
  portugal: "🇵🇹",
  "estados unidos": "🇺🇸", eeuu: "🇺🇸", usa: "🇺🇸",
  méxico: "🇲🇽", mexico: "🇲🇽",
  argentina: "🇦🇷", colombia: "🇨🇴", chile: "🇨🇱", perú: "🇵🇪", peru: "🇵🇪",
  brasil: "🇧🇷", brazil: "🇧🇷", uruguay: "🇺🇾",
  suiza: "🇨🇭", "países bajos": "🇳🇱", "paises bajos": "🇳🇱", holanda: "🇳🇱",
  bélgica: "🇧🇪", belgica: "🇧🇪", irlanda: "🇮🇪", austria: "🇦🇹",
  suecia: "🇸🇪", noruega: "🇳🇴", dinamarca: "🇩🇰", "república checa": "🇨🇿",
  australia: "🇦🇺", canadá: "🇨🇦", canada: "🇨🇦", japón: "🇯🇵", japon: "🇯🇵",
};

export const flagOf = (country) => FLAGS[(country || "").trim().toLowerCase()] || "🌍";
