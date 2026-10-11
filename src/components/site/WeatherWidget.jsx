import { useEffect, useState } from "react";

const LAT = 41.6179;
const LON = -1.9667;

// Códigos WMO → descripción + icono (Remixicon)
function wmo(code) {
  const map = {
    0: ["Despejado", "ri-sun-line"],
    1: ["Mayormente despejado", "ri-sun-line"],
    2: ["Parcialmente nublado", "ri-sun-cloudy-line"],
    3: ["Nublado", "ri-cloudy-line"],
    45: ["Niebla", "ri-foggy-line"],
    48: ["Niebla helada", "ri-foggy-line"],
    51: ["Llovizna débil", "ri-drizzle-line"],
    61: ["Lluvia débil", "ri-rainy-line"],
    63: ["Lluvia", "ri-rainy-line"],
    65: ["Lluvia fuerte", "ri-heavy-showers-line"],
    71: ["Nieve débil", "ri-snowy-line"],
    73: ["Nieve", "ri-snowy-line"],
    80: ["Chubascos", "ri-showers-line"],
    95: ["Tormenta", "ri-thunderstorms-line"],
  };
  return map[code] || ["—", "ri-cloud-line"];
}

export default function WeatherWidget({ dark = false }) {
  const [w, setW] = useState(null);

  useEffect(() => {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}` +
      `&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m`;
    fetch(url)
      .then((r) => r.json())
      .then((d) => setW(d.current || null))
      .catch(() => {});
  }, []);

  const [desc, icon] = wmo(w?.weather_code);

  return (
    <div
      data-testid="weather-widget"
      className={`inline-flex items-center gap-3 rounded-2xl border px-4 py-3 shadow-lg backdrop-blur md:gap-4 md:px-5 md:py-4 ${
        dark ? "border-white/10 bg-black/30 text-white" : "border-gray-100 bg-white text-gray-800"
      }`}
    >
      <i className={`${icon} text-3xl text-primary md:text-4xl`} />
      <div className="leading-tight">
        <div className="flex items-baseline gap-1">
          <span className="text-2xl font-bold md:text-4xl">{w ? Math.round(w.temperature_2m) : "--"}</span>
          <span className="text-base md:text-lg">°C</span>
          <span className={`mx-1 text-xs ${dark ? "text-white/40" : "text-gray-400"}`}>|</span>
          <span className={`text-xs md:text-sm ${dark ? "text-white/60" : "text-gray-500"}`}>
            {w ? Math.round(w.wind_speed_10m) : "--"} km/h
          </span>
        </div>
        <div className={`text-xs md:text-sm ${dark ? "text-white/80" : "text-gray-600"}`}>{desc}</div>
        <div className={`text-[10px] md:text-xs ${dark ? "text-white/60" : "text-gray-400"}`}>
          Sensación {w ? Math.round(w.apparent_temperature) : "--"}°C
        </div>
      </div>
    </div>
  );
}
