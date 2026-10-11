import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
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
import ChatWidget from "@/components/site/ChatWidget";
import AppKedamos from "@/components/AppKedamos";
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

  useEffect(() => {
    getPlaces().then(setPlaces).catch(() => {});
    getGallery().then(setGallery).catch(() => {});
    getGalleryCategories().then(setCategories).catch(() => {});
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
    ...places.filter((p) => p.description).map((p) => p.description),
    ...festivities.filter((f) => f.description).map((f) => f.description),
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
          <div className="mt-8">
            <Link
              to="/eventos"
              className="inline-flex items-center gap-2 rounded-button bg-white/15 px-6 py-3 text-lg font-semibold text-white backdrop-blur transition-colors hover:bg-white/25"
            >
              Ir a <AppKedamos className="text-2xl md:text-3xl" /> <i className="ri-arrow-right-line" />
            </Link>
          </div>
        </div>
      </section>

      {/* CONTENIDO con degradado original */}
      <main className="bg-gradient-to-b from-white to-gray-500 dark:from-gray-900 dark:to-gray-950">
        <Reveal><AppKedamosPromo eventsCount={eventsCount} /></Reveal>
        <Reveal><HomeExtras /></Reveal>
        <Reveal><HomeFun places={places} gallery={gallery} facts={facts} /></Reveal>
        <Reveal><DestacadosCarousel places={places} onImage={setLightbox} /></Reveal>
        <Reveal><GaleriaMultimedia gallery={gallery} videos={videos} categories={categories} /></Reveal>
        <Reveal><MapaInteractivo places={places} /></Reveal>
        <Reveal><InformacionVilla info={info} /></Reveal>
        <Reveal><Servicios /></Reveal>
        <Reveal><ActividadesGrid activities={activities} festivities={festivities} /></Reveal>
      </main>

      <ChatWidget />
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
