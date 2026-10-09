import { useState } from "react";

export function GalleryModal({ open, title, images, onClose, onImage }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
      <div
        className="relative flex max-h-[90vh] w-[90vw] max-w-4xl flex-col overflow-hidden rounded-lg bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-gray-200 text-gray-700 hover:bg-primary hover:text-white"
          onClick={onClose}
        >
          <i className="ri-close-line text-2xl" />
        </button>
        <div className="flex-1 overflow-y-auto p-8">
          <h3 className="mb-4 text-2xl font-bold text-gray-900">{title}</h3>
          <div className="flex flex-wrap gap-4">
            {images.map((im, i) => (
              <button
                key={i}
                className="gallery-modal-img-wrapper"
                onClick={() => onImage({ src: im, alt: title, title, images, index: i })}
              >
                <img src={im} alt="" className="gallery-modal-img" loading="lazy" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function VideoModal({ open, videos, onClose }) {
  const [player, setPlayer] = useState(null);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
      <div
        className="relative flex max-h-[90vh] w-[90vw] max-w-4xl flex-col overflow-hidden rounded-lg bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-gray-200 text-gray-700 hover:bg-primary hover:text-white"
          onClick={onClose}
        >
          <i className="ri-close-line text-2xl" />
        </button>
        <div className="flex-1 overflow-y-auto p-8">
          <h3 className="mb-4 text-2xl font-bold text-gray-900">Videos</h3>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {videos.map((v) => (
              <button
                key={v.id}
                className="group relative aspect-video overflow-hidden rounded-lg"
                onClick={() => setPlayer(v)}
              >
                <img
                  src={`https://img.youtube.com/vi/${v.youtube_id}/hqdefault.jpg`}
                  alt={v.title}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/40">
                  <i className="ri-play-circle-fill text-5xl text-white/90" />
                </span>
                <span className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-2 text-xs text-white">
                  {v.title}
                </span>
              </button>
            ))}
          </div>
        </div>

        {player && (
          <div
            className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/80 p-4"
            onClick={() => setPlayer(null)}
          >
            <div className="relative w-full max-w-3xl" onClick={(e) => e.stopPropagation()}>
              <button className="absolute -top-12 right-0 text-3xl text-white" onClick={() => setPlayer(null)}>
                <i className="ri-close-line" />
              </button>
              <iframe
                className="aspect-video w-full rounded-lg shadow-2xl"
                src={`https://www.youtube.com/embed/${player.youtube_id}?autoplay=1&rel=0`}
                title={player.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
