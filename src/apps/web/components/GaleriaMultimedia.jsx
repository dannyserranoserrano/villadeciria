import { useEffect, useState } from "react";
import { GALLERY_CARDS, VIDEO_CARD } from "../config";
import { EventsGalleryModal, GalleryModal, VideoModal } from "./GalleryModals";
import ImageLightbox from "@/components/site/ImageLightbox";
import { useAuthGate } from "@/lib/useAuthGate";
import { getEventsWithImages, getSubcategories } from "@/lib/siteApi";

function CategoryCard({ onOpen, title, text, image, objectTop, isVideo }) {
  return (
    <div className="gallery-item group relative h-80 overflow-hidden rounded-lg shadow-md md:h-[30rem]">
      <img
        src={image}
        alt={title}
        loading="lazy"
        className={`h-full w-full object-cover ${objectTop ? "object-top" : "object-center"}`}
      />
      <div className="gallery-overlay absolute inset-0 flex flex-col items-center justify-center p-6 opacity-100 transition-opacity duration-300 md:opacity-0 md:group-hover:opacity-100">
        {isVideo && <i className="ri-play-circle-fill mb-2 text-5xl text-white drop-shadow-lg" />}
        <h3 className="mb-2 text-xl font-bold text-white">{title}</h3>
        <p className="mb-4 text-center text-white">{text}</p>
        <button
          onClick={onOpen}
          className="whitespace-nowrap rounded-xl bg-white/20 px-4 py-2 text-white backdrop-blur-sm transition-colors hover:bg-white/30"
        >
          Ver más
        </button>
      </div>
    </div>
  );
}

export default function GaleriaMultimedia({ gallery, videos, categories }) {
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
      ? categories.map((c) => ({ kind: "gallery", key: c.key, title: c.title, text: c.description, image: c.cover_image, objectTop: true }))
      : GALLERY_CARDS.map((c) => ({ kind: "gallery", key: c.key, title: c.title, text: c.text, image: c.image, objectTop: true }));

  const allCards = [
    ...catCards,
    { kind: "video", title: VIDEO_CARD.title, text: VIDEO_CARD.text, image: VIDEO_CARD.image, isVideo: true },
    ...(eventsWithImages.length
      ? [{ kind: "events", title: "Eventos realizados", text: "Recuerdos de los eventos que hemos celebrado", image: eventsWithImages[0].images[0] }]
      : []),
  ];

  const openCard = (c) =>
    gate(() => {
      if (c.kind === "gallery") setModal({ type: "gallery", key: c.key });
      else setModal({ type: c.kind });
    });

  const total = allCards.length;
  const go = (i) => setIndex(((i % total) + total) % total);

  return (
    <section id="galeria" className="py-12 md:py-20">
      <div className="container mx-auto px-4">
        <h2 className="font-pacifico mb-8 md:mb-16 text-center text-4xl">Galería Multimedia</h2>

        {/* Carrusel: una tarjeta a la vez (mitad de ancho, más alto) */}
        <div className="relative mx-auto max-w-2xl overflow-hidden rounded-lg">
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
                className={`h-2.5 w-2.5 rounded-full transition-colors ${i === index ? "bg-white" : "bg-white/50"}`}
              />
            ))}
          </div>
        </div>
      </div>

      <GalleryModal
        open={modal?.type === "gallery"}
        title={catCards.find((c) => c.key === modal?.key)?.title || "Galería"}
        items={(gallery || []).filter((g) => g.category === modal?.key)}
        subcovers={subcovers}
        onClose={() => setModal(null)}
        onImage={(img) => gate(() => setLightbox(img))}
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
        images={lightbox?.images}
        index={lightbox?.index}
        onClose={() => setLightbox(null)}
      />
    </section>
  );
}
