import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  getActivities,
  getFestivities,
  getGallery,
  getInfo,
  getPlaces,
} from "@/lib/siteApi";
import { listEvents } from "@/lib/api";
import WeatherWidget from "@/components/site/WeatherWidget";
import AppKedamosPromo from "../components/AppKedamosPromo";
import HomeExtras from "../components/HomeExtras";
import HomeFun from "../components/HomeFun";
import Reveal from "@/components/site/Reveal";
import DestacadosCarousel from "../components/DestacadosCarousel";
import InformacionVilla from "../components/InformacionVilla";
import ActividadesGrid from "../components/ActividadesGrid";
import ImageLightbox from "@/components/site/ImageLightbox";
import { useSuggestion } from "@/lib/suggestionContext";

export default function WebHome() {
  const [places, setPlaces] = useState([]);
  const [gallery, setGallery] = useState([]);
  const [info, setInfo] = useState([]);
  const [activities, setActivities] = useState([]);
  const [festivities, setFestivities] = useState([]);
  const [eventsCount, setEventsCount] = useState(0);
  const [lightbox, setLightbox] = useState(null);
  const { openSuggestion } = useSuggestion();

  useEffect(() => {
    getPlaces().then(setPlaces).catch(() => {});
    getGallery().then(setGallery).catch(() => {});
    getInfo().then(setInfo).catch(() => {});
    getActivities().then(setActivities).catch(() => {});
    getFestivities().then(setFestivities).catch(() => {});
    listEvents({ onlyUpcoming: true })
      .then((e) => setEventsCount(e.length))
      .catch(() => {});
  }, []);

  const scrollToDestacados = () =>
    document.getElementById("destacados")?.scrollIntoView({ behavior: "smooth" });

  const facts = [
    "En 1752, según el Catastro de Ensenada, Ciria tenía 4.535 ovejas, 93 mulas y 84 asnos.",
    "El término de Ciria ocupaba 33.800 varas de circunferencia, equivalentes a 6 leguas y 3/4.",
    "En 1752 había 110 casas habitables y 4 arruinadas en Ciria.",
    "Según Madoz (1847), Ciria tenía 144 vecinos y 592 almas a mediados del siglo XIX.",
    "El castillo de Ciria, de Don Álvaro de Luna, fue declarado Bien de Interés Cultural en 1949.",
    "Ciria fue un punto clave en las rutas de comercio entre Castilla y Aragón.",
    "En 1752, el médico de Ciria ganaba 2.282 reales al año, el boticario 1.682 y el cirujano 1.270.",
    "El Catastro de Ensenada de 1752 recoge 110 casas habitables, 4.535 ovejas y 30.800 fanegas de tierra en Ciria.",
    "¿Sabías que puedes ver el Catastro de Ensenada original (1752) en la sección Archivos históricos?",
    "¿Sabías que puedes preguntar al asistente de Ciria sobre historia, rutas o gastronomía?",
    "¿Sabías que en la sección Archivos históricos hay 22 manuscritos de PARES de 1492 a 1791?",
    "¿Sabías que puedes descargar en PDF la cartografía histórica de Ciria (53 hojas)?",
  ];

  return (
    <div>
      {/* HERO (pantalla completa) */}
      <section className="hero-section relative flex items-center justify-center text-center">
        <div className="absolute left-1/2 top-6 z-40 -translate-x-1/2 md:top-10">
          <WeatherWidget dark />
        </div>
        <div className="relative z-10 px-4">
          <h1 className="font-pacifico mb-4 text-4xl text-white sm:mb-6 sm:text-5xl md:text-7xl">Descubre la Villa de Ciria</h1>
          <p className="mx-auto mb-6 max-w-3xl text-xl text-white sm:mb-10 md:text-2xl">
            Un tesoro escondido en la provincia de Soria con paisajes impresionantes y rica historia
          </p>
          <div className="flex flex-col items-center gap-2 sm:gap-3">
            <button
              onClick={scrollToDestacados}
              className="whitespace-nowrap rounded-xl border-2 border-transparent bg-transparent px-6 py-3 text-base font-semibold text-white transition-all duration-200 hover:scale-105 hover:bg-primary active:scale-95 sm:px-8 sm:py-4 sm:text-lg"
            >
              Explorar Ahora
            </button>
            <Link
              to="/galeria"
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border-2 border-transparent bg-transparent px-6 py-3 text-base font-semibold text-white transition-all duration-200 hover:scale-105 hover:bg-primary active:scale-95 sm:px-8 sm:py-4 sm:text-lg"
            >
              <i className="ri-image-line" aria-hidden="true" /> Galería Multimedia
            </Link>
          </div>
        </div>
      </section>

      {/* CONTENIDO con degradado original */}
      <main className="bg-gradient-to-b from-white to-gray-500 dark:from-gray-900 dark:to-gray-950">
        <Reveal><AppKedamosPromo eventsCount={eventsCount} /></Reveal>
        <Reveal><DestacadosCarousel places={places} onImage={setLightbox} /></Reveal>
        <Reveal><InformacionVilla info={info} /></Reveal>

        <Reveal>
          <section className="pt-8">
            <div className="mx-auto max-w-6xl px-4">
              <h2 className="font-pacifico my-4 text-center text-4xl">El pueblo en un vistazo</h2>
            </div>
            <HomeFun places={places} gallery={gallery} facts={facts} embedded />
            <HomeExtras embedded />
          </section>
        </Reveal>

        <Reveal><ActividadesGrid activities={activities} festivities={festivities} /></Reveal>
      </main>


      <ImageLightbox
        src={lightbox?.src}
        alt={lightbox?.alt}
        images={lightbox?.images}
        index={lightbox?.index}
        onClose={() => setLightbox(null)}
      />
    </div>
  );
}