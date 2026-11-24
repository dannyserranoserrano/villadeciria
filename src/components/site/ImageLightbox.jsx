import { useEffect, useState } from "react";
import { reportContent, getGalleryLikes, hasGalleryLike, toggleGalleryLike } from "@/lib/siteApi";
import { useAuth } from "@/lib/authContext";
import ShareButtons from "@/components/site/ShareButtons";

/**
 * Visor de imágenes a pantalla completa con navegación (flechas + teclado)
 * cuando se le pasa una lista `images`.
 */
export default function ImageLightbox({ src, alt, title, images, imageIds, index = 0, onClose }) {
  const { user } = useAuth();
  const list = Array.isArray(images) && images.length ? images : src ? [src] : [];
  const [i, setI] = useState(index);
  const [reported, setReported] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [liked, setLiked] = useState(false);
  const [likeBusy, setLikeBusy] = useState(false);

  useEffect(() => {
    setI(index || 0);
  }, [index, src]);

  const currentId = imageIds?.[i] ?? null;

  useEffect(() => {
    if (!currentId) {
      setLikeCount(0);
      setLiked(false);
      return;
    }
    getGalleryLikes(currentId).then(setLikeCount).catch(() => {});
    if (user) {
      hasGalleryLike(user.id, currentId).then(setLiked).catch(() => {});
    } else {
      setLiked(false);
    }
  }, [currentId, user]);

  const handleLike = async (e) => {
    e.stopPropagation();
    if (!user || !currentId) return;
    setLikeBusy(true);
    try {
      const nowLiked = await toggleGalleryLike(user.id, currentId);
      setLiked(nowLiked);
      setLikeCount((c) => Math.max(0, c + (nowLiked ? 1 : -1)));
    } catch {}
    finally {
      setLikeBusy(false);
    }
  };

  useEffect(() => {
    if (!list.length) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
      if (e.key === "ArrowLeft") setI((p) => (p - 1 + list.length) % list.length);
      if (e.key === "ArrowRight") setI((p) => (p + 1) % list.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [list.length, onClose]);

  if (!list.length) return null;

  const multiple = list.length > 1;
  const current = list[i] ?? src;
  const go = (d) => setI((p) => (p + d + list.length) % list.length);

  const handleReport = async (e) => {
    e.stopPropagation();
    const reason = window.prompt("¿Por qué reportas esta imagen? (contenido inapropiado, etc.)");
    if (!reason) return;
    try {
      await reportContent({ image: current, reason });
      setReported(true);
    } catch {
      alert("No se pudo enviar el reporte.");
    }
  };

  return (
    <div data-testid="lightbox" className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
      <button
        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-gray-700 hover:bg-white"
        onClick={onClose}
        aria-label="Cerrar"
      >
        <i className="ri-close-line text-2xl" />
      </button>

      <button
        data-testid="lightbox-report"
        onClick={handleReport}
        className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-full bg-black/60 px-5 py-2.5 text-base font-medium text-white hover:bg-black/80"
      >
        <i className="ri-flag-line" /> {reported ? "Reportado" : "Reportar"}
      </button>

      <div
        className="absolute bottom-4 left-4 rounded-xl bg-white/95 p-2 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        {currentId && (
          <button
            type="button"
            onClick={handleLike}
            disabled={!user || likeBusy}
            className="mb-2 flex w-full items-center justify-center gap-1 rounded-full border border-gray-200 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-60"
            title={user ? "Me gusta" : "Inicia sesión para dar Me gusta"}
          >
            <i className={liked ? "ri-heart-fill text-red-500" : "ri-heart-line"} />
            {likeCount}
          </button>
        )}
        <ShareButtons
          url={current}
          text={title ? `Foto de Villa de Ciria: ${title}` : "Foto de Villa de Ciria"}
          compact
        />
      </div>

      {title && (
        <div className="absolute left-1/2 top-4 -translate-x-1/2 rounded-full bg-black/50 px-4 py-1 text-sm text-white">
          {title}
        </div>
      )}

      {multiple && (
        <>
          <button
            className="absolute left-4 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm hover:bg-white/30"
            data-testid="lightbox-prev"
            onClick={(e) => {
              e.stopPropagation();
              go(-1);
            }}
            aria-label="Anterior"
          >
            <i className="ri-arrow-left-s-line text-3xl" />
          </button>
          <button
            className="absolute right-4 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm hover:bg-white/30"
            data-testid="lightbox-next"
            onClick={(e) => {
              e.stopPropagation();
              go(1);
            }}
            aria-label="Siguiente"
          >
            <i className="ri-arrow-right-s-line text-3xl" />
          </button>
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-3 py-1 text-sm text-white">
            {i + 1} / {list.length}
          </div>
        </>
      )}

      <img
        src={current}
        alt={alt || ""}
        className="max-h-[85vh] w-auto rounded-lg shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  );
}
