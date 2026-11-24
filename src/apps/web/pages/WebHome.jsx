import { useEffect, useState } from "react";
import {
  getActivities,
  getFestivities,
  getGallery,
  getGalleryCategories,
  getInfo,
  getPlaces,
  getVideos,
} from "@/lib/siteApi";
import { listEvents } from "@/lib/api";
import WeatherWidget from "@/components/site/WeatherWidget";
import AppKedamosPromo from "../components/AppKedamosPromo";
import HomeExtras from "../components/HomeExtras";
import HomeFun from "../components/HomeFun";
import Reveal from "@/components/site/Reveal";
import DestacadosCarousel from "../components/DestacadosCarousel";
import GaleriaMultimedia from "../components/GaleriaMultimedia";
import MapaInteractivo from "../components/MapaInteractivo";
import InformacionVilla from "../components/InformacionVilla";
import Servicios from "../components/Servicios";
import ActividadesGrid from "../components/ActividadesGrid";
import ImageLightbox from "@/components/site/ImageLightbox";
import { useSuggestion } from "@/lib/suggestionContext";

export default function WebHome() {
  const [places, setPlaces] = useState([]);
  const [gallery, setGallery] = useState([]);
  const [categories, setCategories] = useState([]);
  const [videos, setVideos] = useState([]);
  const [info, setInfo] = useState([]);
  const [activities, setActivities] = useState([]);
  const [festivities, setFestivities] = useState([]);
  const [eventsCount, setEventsCount] = useState(0);
  const [lightbox, setLightbox] = useState(null);
  const { openSuggestion } = useSuggestion();

  useEffect(() => {
    getPlaces().then(setPlaces).catch(() => {});
    getGallery().then(setGallery).catch(() => {});
    getGalleryCategories(true).then(setCategories).catch(() => {});
    getVideos().then(setVideos).catch(() => {});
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
    "El Catastro de Ensenada de 1752 se interrumpió en la pregunta 33.ª: faltan las preguntas 34 a 40.",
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
          <h1 className="font-pacifico mb-6 text-4xl text-white sm:text-5xl md:text-7xl">Descubre la Villa de Ciria</h1>
          <p className="mx-auto mb-10 max-w-3xl text-xl text-white md:text-2xl">
            Un tesoro escondido en la provincia de Soria con paisajes impresionantes y rica historia
          </p>
          <button
            onClick={scrollToDestacados}
            className="whitespace-nowrap rounded-xl border-2 border-transparent px-8 py-4 text-lg font-semibold text-white transition-colors hover:border-blue-600 hover:bg-blue-600"
          >
            Explorar Ahora
          </button>
        </div>
      </section>

      {/* CONTENIDO con degradado original */}
      <main className="bg-gradient-to-b from-white to-gray-500 dark:from-gray-900 dark:to-gray-950">
        <Reveal><AppKedamosPromo eventsCount={eventsCount} /></Reveal>
        <Reveal><HomeExtras /></Reveal>
        <Reveal>
          <div className="py-4 text-center">
            <button
              type="button"
              onClick={openSuggestion}
              className="btn btn-primary px-8 py-4 text-lg"
            >
              <i className="ri-lightbulb-line mr-2" /> Sugerencias
            </button>
            <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
              Envía tus comentarios o sugerencias.
            </p>
          </div>
        </Reveal>
        <Reveal><HomeFun places={places} gallery={gallery} facts={facts} /></Reveal>
        <Reveal><DestacadosCarousel places={places} onImage={setLightbox} /></Reveal>
        <Reveal><GaleriaMultimedia gallery={gallery} videos={videos} categories={categories} /></Reveal>
        <Reveal><MapaInteractivo places={places} /></Reveal>
        <Reveal><InformacionVilla info={info} /></Reveal>
        <Reveal><Servicios /></Reveal>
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
