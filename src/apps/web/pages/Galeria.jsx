import { useEffect, useMemo, useState } from "react";
import { getGallery, getVideos } from "@/lib/siteApi";
import ImageLightbox from "@/components/site/ImageLightbox";

export default function Galeria() {
  const [images, setImages] = useState([]);
  const [videos, setVideos] = useState([]);
  const [lightbox, setLightbox] = useState(null);
  const [video, setVideo] = useState(null);

  useEffect(() => {
    getGallery().then(setImages).catch(() => {});
    getVideos().then(setVideos).catch(() => {});
  }, []);

  const groups = useMemo(() => {
    const g = {};
    for (const im of images) {
      const key = im.group_title ? `${im.category} · ${im.group_title}` : im.category;
      (g[key] ||= []).push(im);
    }
    return g;
  }, [images]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <h1 className="text-4xl">Galería</h1>

      {Object.entries(groups).map(([title, imgs]) => (
        <section key={title} className="mt-10">
          <h2 className="mb-4 text-2xl capitalize">{title}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {imgs.map((im) => (
              <button key={im.id} className="group overflow-hidden rounded-lg" onClick={() => setLightbox({ src: im.image, alt: title })}>
                <img src={im.image} alt="" loading="lazy" className="h-44 w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              </button>
            ))}
          </div>
        </section>
      ))}

      {videos.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-4 text-2xl">Vídeos</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {videos.map((v) => (
              <button key={v.id} className="group relative overflow-hidden rounded-lg" onClick={() => setVideo(v)}>
                <img src={`https://img.youtube.com/vi/${v.youtube_id}/hqdefault.jpg`} alt={v.title} loading="lazy" className="aspect-video w-full object-cover" />
                <span className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/40">
                  <i className="ri-play-circle-fill text-5xl text-white/90" />
                </span>
                <span className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-2 text-xs text-white">{v.title}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <ImageLightbox src={lightbox?.src} alt={lightbox?.alt} onClose={() => setLightbox(null)} />
      {video && (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/80 p-4" onClick={() => setVideo(null)}>
          <div className="relative w-full max-w-3xl" onClick={(e) => e.stopPropagation()}>
            <button className="absolute -top-12 right-0 text-3xl text-white" onClick={() => setVideo(null)}>
              <i className="ri-close-line" />
            </button>
            <iframe
              className="aspect-video w-full rounded-lg shadow-2xl"
              src={`https://www.youtube.com/embed/${video.youtube_id}?autoplay=1&rel=0`}
              title={video.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      )}
    </div>
  );
}
