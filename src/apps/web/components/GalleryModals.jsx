import { useEffect, useState } from "react";
import { useAuth } from "@/lib/authContext";
import { toggleGalleryLike, getGalleryLikes, hasGalleryLike } from "@/lib/siteApi";
import BackButton from "@/components/layout/BackButton";

export function GalleryModal({ open, title, items, subcovers, onClose, onImage }) {
  const { user } = useAuth();
  const [sub, setSub] = useState(null);
  const [q, setQ] = useState("");
  const [likes, setLikes] = useState({}); // imageId -> count
  const [liked, setLiked] = useState({}); // imageId -> boolean
  const [likeBusy, setLikeBusy] = useState({});

  useEffect(() => {
    if (open) {
      setSub(null);
      setQ("");
      // Cargar likes para las imágenes del modal
      const ids = [...new Set((items || []).map((it) => it.id).filter(Boolean))];
      if (ids.length) {
        Promise.all(
          ids.map(async (id) => {
            const count = await getGalleryLikes(id).catch(() => 0);
            const isLiked = user ? await hasGalleryLike(user.id, id).catch(() => false) : false;
            return { id, count, isLiked };
          })
        ).then((res) => {
          const l = {};
          const lk = {};
          for (const r of res) {
            l[r.id] = r.count;
            lk[r.id] = r.isLiked;
          }
          setLikes(l);
          setLiked(lk);
        });
      }
    }
  }, [open, title, items, user]);

  const handleLike = async (imageId) => {
    if (!user) return;
    setLikeBusy((b) => ({ ...b, [imageId]: true }));
    try {
      const nowLiked = await toggleGalleryLike(user.id, imageId);
      setLiked((lk) => ({ ...lk, [imageId]: nowLiked }));
      setLikes((l) => ({ ...l, [imageId]: (l[imageId] || 0) + (nowLiked ? 1 : -1) }));
    } catch {}
    finally {
      setLikeBusy((b) => ({ ...b, [imageId]: false }));
    }
  };

  if (!open) return null;
  const list = items || [];
  const all = list.map((it) => it.image);
  const groups = {};
  list.forEach((it, idx) => {
    const key = it.group_title || "";
    (groups[key] ||= []).push({ image: it.image, index: idx });
  });
  const subKeys = Object.keys(groups).filter((k) => k !== "");
  const hasSubs = subKeys.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
      <div
        className="relative flex max-h-[90vh] w-[90vw] max-w-4xl flex-col overflow-hidden rounded-lg bg-white shadow-2xl dark:bg-gray-800"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-gray-200 text-gray-700 hover:bg-primary hover:text-white"
          onClick={onClose}
        >
          <i className="ri-close-line text-2xl" />
        </button>
        <div className="flex-1 overflow-y-auto p-8">
          {sub && (
            <BackButton
              onClick={() => setSub(null)}
              label="Subcategorías"
              className="mb-3"
            />
          )}
          <h3 className="mb-4 text-2xl font-bold text-gray-900 dark:text-gray-100">{sub || title}</h3>

          <div className="relative mb-4">
            <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input className="input pl-9" placeholder="Buscar por subcategoría…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>

          {/* Búsqueda: imágenes de subcategorías que coincidan */}
          {q.trim() ? (
            <div className="flex flex-wrap gap-4">
              {list
                .map((it, origIdx) => ({ ...it, origIdx }))
                .filter((it) => (it.group_title || "").toLowerCase().includes(q.trim().toLowerCase()))
                .map((it) => (
                  <div key={it.origIdx} className="relative">
                    <button
                      className="gallery-modal-img-wrapper"
                      onClick={() => onImage({ src: it.image, alt: title, title: sub || title, images: all, index: it.origIdx })}
                    >
                      <img src={it.image} alt="" className="gallery-modal-img" loading="lazy" />
                    </button>
                    {it.id && (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); handleLike(it.id); }}
                        disabled={likeBusy[it.id]}
                        className="absolute bottom-1 right-1 z-10 flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-xs shadow dark:bg-gray-800/80"
                      >
                        <i className={liked[it.id] ? "ri-heart-fill text-red-500" : "ri-heart-line"} />
                        {likes[it.id] || 0}
                      </button>
                    )}
                  </div>
                ))}
            </div>
          ) : hasSubs && sub === null ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {subKeys.map((k) => (
                <button
                  key={k}
                  className="group relative h-40 overflow-hidden rounded-lg"
                  onClick={() => setSub(k)}
                >
                  <img src={subcovers?.[k] || groups[k][0].image} alt={k} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  <span className="absolute inset-0 flex items-end bg-gradient-to-t from-black/70 to-transparent p-3 text-left text-white">
                    <span>
                      <b>{k}</b>
                      <br />
                      <span className="text-xs">{groups[k].length} imágenes</span>
                    </span>
                  </span>
                </button>
              ))}
            </div>
          ) : (
            /* Nivel 2: imágenes (de una subcategoría o todas) */
            <div className="flex flex-wrap gap-4">
              {(sub ? groups[sub] : list.map((it, idx) => ({ image: it.image, index: idx, id: it.id }))).map(
                ({ image, index, id }) => (
                  <div key={index} className="relative">
                    <button
                      className="gallery-modal-img-wrapper"
                      onClick={() => onImage({ src: image, alt: title, title: sub || title, images: all, index })}
                    >
                      <img src={image} alt="" className="gallery-modal-img" loading="lazy" />
                    </button>
                    {id && (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); handleLike(id); }}
                        disabled={likeBusy[id]}
                        className="absolute bottom-1 right-1 z-10 flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-xs shadow dark:bg-gray-800/80"
                      >
                        <i className={liked[id] ? "ri-heart-fill text-red-500" : "ri-heart-line"} />
                        {likes[id] || 0}
                      </button>
                    )}
                  </div>
                ),
              )}
            </div>
          )}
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
        className="relative flex max-h-[90vh] w-[90vw] max-w-4xl flex-col overflow-hidden rounded-lg bg-white shadow-2xl dark:bg-gray-800"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-gray-200 text-gray-700 hover:bg-primary hover:text-white"
          onClick={onClose}
        >
          <i className="ri-close-line text-2xl" />
        </button>
        <div className="flex-1 overflow-y-auto p-8">
          <h3 className="mb-4 text-2xl font-bold text-gray-900 dark:text-gray-100">Videos</h3>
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

export function EventsGalleryModal({ open, events, onClose, onSelect }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
      <div
        className="relative flex max-h-[90vh] w-[90vw] max-w-4xl flex-col overflow-hidden rounded-lg bg-white shadow-2xl dark:bg-gray-800"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-gray-200 text-gray-700 hover:bg-primary hover:text-white"
          onClick={onClose}
        >
          <i className="ri-close-line text-2xl" />
        </button>
        <div className="flex-1 overflow-y-auto p-8">
          <h3 className="mb-4 text-2xl font-bold text-gray-900 dark:text-gray-100">Eventos realizados</h3>
          {events.length === 0 ? (
            <p className="text-gray-500">Aún no hay imágenes de eventos.</p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((ev) => (
                <button key={ev.id} className="group relative overflow-hidden rounded-lg" onClick={() => onSelect(ev)}>
                  <img src={ev.images[0]} alt={ev.name} className="h-40 w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  <span className="absolute inset-0 flex items-end bg-gradient-to-t from-black/70 to-transparent p-3 text-left text-white">
                    <span>
                      <b>{ev.name}</b>
                      <br />
                      <span className="text-xs">{ev.images.length} imágenes</span>
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
