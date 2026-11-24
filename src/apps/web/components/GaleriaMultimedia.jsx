import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { GALLERY_CARDS, VIDEO_CARD } from "../config";
import { EventsGalleryModal, GalleryModal, VideoModal } from "./GalleryModals";
import ImageLightbox from "@/components/site/ImageLightbox";
import { useAuthGate } from "@/lib/useAuthGate";
import { getEventsWithImages, getSubcategories } from "@/lib/siteApi";

function CategoryCard({ onOpen, title, text, image, objectTop, isVideo, isPublic, compact, alwaysVisible }) {
  return (
    <div data-public={isPublic ? "1" : "0"} className={`gallery-item group relative overflow-hidden rounded-lg shadow-md ${compact ? "h-64 md:h-80" : "h-80 md:h-[30rem]"}`}>
      <img
        src={image}
        alt={title}
        loading="lazy"
        className={`h-full w-full object-cover ${objectTop ? "object-top" : "object-center"}`}
      />
      {isVideo && (
        <i className="ri-play-circle-fill absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-5xl text-white drop-shadow-lg" />
      )}
      {/* El título se ve siempre; la descripción y el botón aparecen al pasar el
          ratón (en móvil se ve todo siempre). */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4">
        <h3 className="text-xl font-bold text-white">{title}</h3>
        <div className={alwaysVisible ? "" : "transition-all duration-300 md:max-h-0 md:overflow-hidden md:opacity-0 md:group-hover:max-h-60 md:group-hover:opacity-100"}>
          <p className="mt-1 text-sm text-white/90">{text}</p>
          <button
            onClick={onOpen}
            className="mt-3 whitespace-nowrap rounded-xl bg-white/20 px-4 py-2 text-white backdrop-blur-sm transition-colors hover:bg-white/30"
          >
            Ver más
          </button>
        </div>
      </div>
    </div>
  );
}

export default function GaleriaMultimedia({ gallery, videos, categories, grid = false }) {
  const [modal, setModal] = useState(null); // { type:'gallery'|'video'|'events', key? }
  const [lightbox, setLightbox] = useState(null);
  const [index, setIndex] = useState(0);
  const [eventsWithImages, setEventsWithImages] = useState([]);
  const [subcats, setSubcats] = useState([]);
  const gate = useAuthGate();

  useEffect(() => {
    getEventsWithImages().then(setEventsWithImages).catch(() => {});
    getSubcategories().then(setSubcats).catch(() => {});
  }, []);

  const subcovers = {};
  for (const s of subcats) {
    if (s.category === modal?.key && s.cover_image) subcovers[s.title] = s.cover_image;
  }

  const catCards =
    categories && categories.length
      ? categories.map((c) => ({ kind: "gallery", key: c.key, title: c.title, text: c.description, image: c.cover_image, objectTop: true, isPublic: !!c.is_public }))
      : GALLERY_CARDS.map((c) => ({ kind: "gallery", key: c.key, title: c.title, text: c.text, image: c.image, objectTop: true, isPublic: false }));

  const allCards = [
    ...catCards,
    { kind: "video", title: VIDEO_CARD.title, text: VIDEO_CARD.text, image: VIDEO_CARD.image, isVideo: true },
    ...(eventsWithImages.length
      ? [{ kind: "events", title: "Eventos realizados", text: "Recuerdos de los eventos que hemos celebrado", image: eventsWithImages[0].images[0] }]
      : []),
  ];

  const openCard = (c) => {
    const open = () => {
      if (c.kind === "gallery") setModal({ type: "gallery", key: c.key, isPublic: c.isPublic });
      else setModal({ type: c.kind });
    };
    // Las categorías marcadas como públicas se abren sin exigir sesión.
    if (c.isPublic) open();
    else gate(open);
  };

  const total = allCards.length;
  const go = (i) => setIndex(((i % total) + total) % total);

  const modals = (
    <>
      <GalleryModal
        open={modal?.type === "gallery"}
        title={catCards.find((c) => c.key === modal?.key)?.title || "Galería"}
        items={(gallery || []).filter((g) => g.category === modal?.key)}
        subcovers={subcovers}
        onClose={() => setModal(null)}
        onImage={(img) => (modal?.isPublic ? setLightbox(img) : gate(() => setLightbox(img)))}
      />
      <VideoModal open={modal?.type === "video"} videos={videos || []} onClose={() => setModal(null)} />
      <EventsGalleryModal
        open={modal?.type === "events"}
        events={eventsWithImages}
        onClose={() => setModal(null)}
        onSelect={(ev) =>
          setLightbox({ src: ev.images[0], alt: ev.name, title: ev.name, images: ev.images, index: 0 })
        }
      />
      <ImageLightbox
        src={lightbox?.src}
        alt={lightbox?.alt}
        title={lightbox?.title}
        images={lightbox?.images}
        imageIds={lightbox?.imageIds}
        index={lightbox?.index}
        onClose={() => setLightbox(null)}
      />
    </>
  );

  if (grid) {
    return (
      <section id="galeria" className="py-12 md:py-20">
        <div className="container mx-auto px-4">
          <h2 className="font-pacifico mb-8 md:mb-12 text-center text-4xl">Galería Multimedia</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {allCards.map((c, i) => (
              <CategoryCard
                key={c.key || i}
                title={c.title}
                text={c.text}
                image={c.image}
                objectTop={c.objectTop}
                isVideo={c.isVideo}
                isPublic={c.isPublic}
                compact
                alwaysVisible
                onOpen={() => openCard(c)}
              />
            ))}
          </div>
        </div>
        {modals}
      </section>
    );
  }

  return (
    <section id="galeria" className="py-12 md:py-20">
      <div className="container mx-auto px-4">
        <h2 className="font-pacifico mb-8 md:mb-16 text-center text-4xl">Galería Multimedia</h2>

        <div
          className="relative mx-auto max-w-2xl overflow-hidden rounded-lg outline-none focus:ring-2 focus:ring-primary/40"
          tabIndex={0}
          role="region"
          aria-roledescription="carrusel"
          aria-label="Galería Multimedia"
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") go(index - 1);
            else if (e.key === "ArrowRight") go(index + 1);
          }}
        >
          <button
            type="button"
            aria-label="Tarjeta anterior"
            onClick={() => go(index - 1)}
            className="absolute left-4 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/30 text-2xl text-white backdrop-blur-sm transition-colors hover:bg-white/50"
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="Tarjeta siguiente"
            onClick={() => go(index + 1)}
            className="absolute right-4 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/30 text-2xl text-white backdrop-blur-sm transition-colors hover:bg-white/50"
          >
            ›
          </button>

          <div
            className="flex w-full transition-transform duration-500"
            style={{ transform: `translateX(-${index * 100}%)` }}
          >
            {allCards.map((c, i) => (
              <div key={c.key || i} className="w-full shrink-0">
                <CategoryCard
                  title={c.title}
                  text={c.text}
                  image={c.image}
                  objectTop={c.objectTop}
                  isVideo={c.isVideo}
                  isPublic={c.isPublic}
                  onOpen={() => openCard(c)}
                />
              </div>
            ))}
          </div>

          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
            {allCards.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Ir a la tarjeta ${i + 1}`}
                onClick={() => go(i)}
                className={`h-2.5 w-2.5 shrink-0 min-h-0 rounded-full transition-colors ${i === index ? "bg-white" : "bg-white/50"}`}
              />
            ))}
          </div>
        </div>
        <div className="mt-6 text-center">
          <Link to="/galeria" className="btn btn-primary">
            <i className="ri-grid-fill" /> Ver todas las categorías
          </Link>
        </div>
      </div>
      {modals}
    </section>
  );
}
