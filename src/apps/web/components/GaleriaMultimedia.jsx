import { useEffect, useState } from "react";
import { GALLERY_CARDS, VIDEO_CARD } from "../config";
import { EventsGalleryModal, GalleryModal, VideoModal } from "./GalleryModals";
import ImageLightbox from "@/components/site/ImageLightbox";
import { useAuthGate } from "@/lib/useAuthGate";
import { getEventsWithImages, getSubcategories } from "@/lib/siteApi";

function CategoryCard({ onOpen, title, text, image, objectTop, isVideo }) {
  return (
    <div className="gallery-item group relative h-80 overflow-hidden rounded-lg shadow-md">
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

  const cards =
    categories && categories.length
      ? categories.map((c) => ({ key: c.key, title: c.title, text: c.description, image: c.cover_image }))
      : GALLERY_CARDS;

  const openGallery = (key) => gate(() => setModal({ type: "gallery", key }));

  return (
    <section id="galeria" className="py-20">
      <div className="container mx-auto px-4">
        <h2 className="mb-16 text-center text-4xl font-bold">Galería Multimedia</h2>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {cards.map((c) => (
            <CategoryCard
              key={c.key}
              title={c.title}
              text={c.text}
              image={c.image}
              objectTop
              onOpen={() => openGallery(c.key)}
            />
          ))}
        </div>
      </div>

      <div className="container mx-auto px-4 py-4">
        <div className="flex flex-wrap justify-center gap-6">
          <div className="w-full md:w-1/3">
            <CategoryCard
              title={VIDEO_CARD.title}
              text={VIDEO_CARD.text}
              image={VIDEO_CARD.image}
              isVideo
              onOpen={() => gate(() => setModal({ type: "video" }))}
            />
          </div>
          {eventsWithImages.length > 0 && (
            <div className="w-full md:w-1/3">
              <CategoryCard
                title="Eventos realizados"
                text="Recuerdos de los eventos que hemos celebrado"
                image={eventsWithImages[0].images[0]}
                onOpen={() => gate(() => setModal({ type: "events" }))}
              />
            </div>
          )}
        </div>
      </div>

      <GalleryModal
        open={modal?.type === "gallery"}
        title={cards.find((c) => c.key === modal?.key)?.title || "Galería"}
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
