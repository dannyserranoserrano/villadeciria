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
      {/* HERO */}
      <section className="relative overflow-hidden bg-gray-900 text-white">
        <img src={featured[0]?.image || gallery[0]?.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
        <div className="relative mx-auto max-w-5xl px-4 py-24 text-center">
          <div className="mb-8 flex justify-center">
            <WeatherWidget dark />
          </div>
          <h1 className="text-5xl text-white">Villa de Ciria</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-white/80">
            Historia, paisajes, gastronomía y fiestas. Y las quedadas de la comunidad.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/eventos" className="btn btn-primary">Ver eventos (Kedamos)</Link>
            <Link to="/galeria" className="btn btn-outline !text-white">Galería</Link>
          </div>
        </div>
      </section>

      {/* DESTACADOS */}
      {featured.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-14">
          <h2 className="mb-6 text-3xl">Destacados</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((p) => (
              <button key={p.id} className="group card overflow-hidden text-left" onClick={() => setLightbox({ src: p.image, alt: p.name })}>
                <div className="h-48 overflow-hidden">
                  <img src={p.image} alt={p.name} loading="lazy" className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105" />
                </div>
                <div className="p-4">
                  <h3 className="text-lg">{p.name}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-gray-500">{p.description}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* PRÓXIMOS EVENTOS */}
      <section className="bg-gray-50 py-14">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-3xl">Próximos eventos</h2>
            <Link to="/eventos" className="text-primary hover:underline">Ver todos →</Link>
          </div>
          {events.length === 0 ? (
            <p className="text-gray-400">Todavía no hay eventos programados.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((ev) => (
                <Link key={ev.id} to={`/eventos/${ev.id}`} className="card p-5 transition-shadow hover:shadow-lg">
                  <p className="text-xs font-medium uppercase tracking-wide text-primary">{ev.activities?.name ?? "Actividad"}</p>
                  <h3 className="mt-1 text-lg">{ev.name}</h3>
                  <p className="mt-2 text-sm text-gray-500">{formatDate(ev.date_activity)}</p>
                  <p className="mt-2 font-semibold text-gray-800">{formatPrice(ev.price)}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* GALERÍA PREVIEW */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-3xl">Galería</h2>
          <Link to="/galeria" className="text-primary hover:underline">Ver galería →</Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {gallery.map((g) => (
            <button key={g.id} className="group overflow-hidden rounded-lg" onClick={() => setLightbox({ src: g.image, alt: "" })}>
              <img src={g.image} alt="" loading="lazy" className="h-40 w-full object-cover transition-transform duration-500 group-hover:scale-105" />
            </button>
          ))}
        </div>
      </section>

      <ChatWidget />
      <ImageLightbox src={lightbox?.src} alt={lightbox?.alt} onClose={() => setLightbox(null)} />
    </div>
  );
}
