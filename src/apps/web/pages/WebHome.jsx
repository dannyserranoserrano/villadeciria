import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getGallery, getPlaces } from "@/lib/siteApi";
import { listEvents } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/format";
import WeatherWidget from "@/components/site/WeatherWidget";
import ChatWidget from "@/components/site/ChatWidget";
import ImageLightbox from "@/components/site/ImageLightbox";

export default function WebHome() {
  const [featured, setFeatured] = useState([]);
  const [events, setEvents] = useState([]);
  const [gallery, setGallery] = useState([]);
  const [lightbox, setLightbox] = useState(null);

  useEffect(() => {
    getPlaces().then((p) => setFeatured(p.filter((x) => x.featured))).catch(() => {});
    listEvents({ onlyUpcoming: true }).then((e) => setEvents(e.slice(0, 3))).catch(() => {});
    getGallery().then((g) => setGallery(g.slice(0, 8))).catch(() => {});
  }, []);

  return (
    <div>
      {/* HERO (pantalla completa, imagen del castillo) */}
      <section className="hero-section relative flex items-center justify-center text-center">
        <div className="relative z-10 px-4">
          <div className="mb-8 flex justify-center">
            <WeatherWidget dark />
          </div>
          <h1 className="font-pacifico text-5xl text-white sm:text-6xl">Villa de Ciria</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-white/85">
            Historia, paisajes, gastronomía y fiestas. Y las quedadas de la comunidad.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/eventos" className="btn btn-primary">Ver eventos (Kedamos)</Link>
            <Link to="/galeria" className="rounded-button border border-white/50 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10">
              Galería
            </Link>
          </div>
        </div>
      </section>

      {/* PRÓXIMOS EVENTOS */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mb-8 flex items-center justify-between">
            <h2 className="text-3xl">Próximos eventos</h2>
            <Link to="/eventos" className="text-primary hover:underline">Ver todos →</Link>
          </div>
          {events.length === 0 ? (
            <p className="text-gray-400">Todavía no hay eventos programados.</p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((ev) => (
                <Link key={ev.id} to={`/eventos/${ev.id}`} className="activity-card card p-5">
                  <p className="text-xs font-medium uppercase tracking-wide text-primary">{ev.activities?.name ?? "Actividad"}</p>
                  <h3 className="mt-1 text-xl">{ev.name}</h3>
                  <p className="mt-2 text-gray-500">{formatDate(ev.date_activity)}</p>
                  <p className="mt-2 font-semibold text-gray-800">{formatPrice(ev.price)}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* DESTACADOS */}
      {featured.length > 0 && (
        <section className="bg-gray-50 py-16">
          <div className="mx-auto max-w-7xl px-4">
            <h2 className="mb-8 text-3xl">Destacados</h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((p) => (
                <button
                  key={p.id}
                  className="gallery-item activity-card card overflow-hidden text-left"
                  onClick={() => setLightbox({ src: p.image, alt: p.name })}
                >
                  <div className="relative h-52 overflow-hidden">
                    <img src={p.image} alt={p.name} loading="lazy" className="h-full w-full object-cover object-center" />
                    <div className="gallery-overlay absolute inset-0 flex items-end">
                      <span className="p-4 text-lg font-semibold text-white">{p.name}</span>
                    </div>
                  </div>
                  <p className="line-clamp-3 p-4 text-gray-600">{p.description}</p>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* GALERÍA PREVIEW */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mb-8 flex items-center justify-between">
            <h2 className="text-3xl">Galería</h2>
            <Link to="/galeria" className="text-primary hover:underline">Ver galería →</Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {gallery.map((g) => (
              <button key={g.id} className="gallery-item group overflow-hidden rounded-lg" onClick={() => setLightbox({ src: g.image, alt: "" })}>
                <img src={g.image} alt="" loading="lazy" className="h-44 w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              </button>
            ))}
          </div>
        </div>
      </section>

      <ChatWidget />
      <ImageLightbox src={lightbox?.src} alt={lightbox?.alt} onClose={() => setLightbox(null)} />
    </div>
  );
}
