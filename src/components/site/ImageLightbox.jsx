import { useEffect, useRef, useState } from "react";
import { reportContent, getGalleryLikes, hasGalleryLike, toggleGalleryLike } from "@/lib/siteApi";
import { useAuth } from "@/lib/authContext";
import ShareButtons from "@/components/site/ShareButtons";

/**
 * Visor de imágenes a pantalla completa con navegación (flechas + teclado)
 * cuando se le pasa una lista `images`.
 */
export default function ImageLightbox({ src, alt, title, images, imageIds, index = 0, onClose, review = false }) {
  const { user } = useAuth();
  const list = Array.isArray(images) && images.length ? images : src ? [src] : [];
  const [i, setI] = useState(index);
  const [reported, setReported] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [liked, setLiked] = useState(false);
  const [likeBusy, setLikeBusy] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const imgRef = useRef(null);
  const stageRef = useRef(null);
  const pointersRef = useRef(new Map());
  const dragRef = useRef(null);
  const pinchRef = useRef(null);
  const interactedRef = useRef(false);

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const panLimits = (scale) => {
    const img = imgRef.current;
    if (!img) return { x: 0, y: 0 };
    return {
      x: Math.max(0, (img.offsetWidth * scale - window.innerWidth) / 2 + 24),
      y: Math.max(0, (img.offsetHeight * scale - window.innerHeight) / 2 + 24),
    };
  };

  const changeZoom = (delta) => {
    setZoom((prev) => clamp(prev + delta, 1, 4));
  };

  const resetZoom = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  useEffect(() => {
    setI(index || 0);
  }, [index, src]);

  // Al cambiar de foto se vuelve al tamaño normal.
  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [i, src]);

  // Mantén el desplazamiento dentro de la imagen al cambiar el zoom.
  useEffect(() => {
    if (zoom <= 1) {
      setPan({ x: 0, y: 0 });
      return;
    }
    const limits = panLimits(zoom);
    setPan((prev) => ({
      x: clamp(prev.x, -limits.x, limits.x),
      y: clamp(prev.y, -limits.y, limits.y),
    }));
  }, [zoom]);

  // Zoom con la rueda del ratón; el listener nativo permite evitar el scroll.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const onWheel = (event) => {
      event.preventDefault();
      setZoom((prev) => clamp(prev + (event.deltaY < 0 ? 0.25 : -0.25), 1, 4));
    };
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, [list.length, src]);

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

  const onPointerDown = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (zoom > 1 || pointersRef.current.size > 1) interactedRef.current = true;

    if (pointersRef.current.size === 2) {
      const [a, b] = [...pointersRef.current.values()];
      pinchRef.current = {
        distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
        zoom,
      };
      dragRef.current = null;
      setDragging(false);
      return;
    }

    if (zoom > 1 && pointersRef.current.size === 1) {
      dragRef.current = {
        startX: event.clientX,
        startY: event.clientY,
        panX: pan.x,
        panY: pan.y,
      };
      setDragging(true);
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }
  };

  const onPointerMove = (event) => {
    if (!pointersRef.current.has(event.pointerId)) return;
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointersRef.current.size === 2 && pinchRef.current) {
      const [a, b] = [...pointersRef.current.values()];
      const distance = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
      setZoom(clamp((pinchRef.current.zoom * distance) / pinchRef.current.distance, 1, 4));
      return;
    }

    if (dragRef.current && zoom > 1) {
      const limits = panLimits(zoom);
      setPan({
        x: clamp(dragRef.current.panX + event.clientX - dragRef.current.startX, -limits.x, limits.x),
        y: clamp(dragRef.current.panY + event.clientY - dragRef.current.startY, -limits.y, limits.y),
      });
    }
  };

  const finishPointer = (event) => {
    pointersRef.current.delete(event.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
    if (pointersRef.current.size === 0) {
      dragRef.current = null;
      setDragging(false);
    }
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (interactedRef.current) {
      setTimeout(() => {
        interactedRef.current = false;
      }, 0);
    }
  };

  return (
    <div data-testid="lightbox" className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
      <div
        ref={stageRef}
        className="relative z-0 flex h-full w-full items-center justify-center overflow-hidden"
        style={{ touchAction: "none" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishPointer}
        onPointerCancel={finishPointer}
        onDoubleClick={() => setZoom((prev) => (prev > 1 ? 1 : 2))}
        onClick={(event) => {
          if (!interactedRef.current) return;
          interactedRef.current = false;
          event.stopPropagation();
        }}
      >
        <img
          ref={imgRef}
          src={current}
          alt={alt || ""}
          draggable={false}
          className="max-h-[85vh] max-w-full w-auto select-none rounded-lg shadow-2xl"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transition: dragging ? "none" : "transform 120ms ease-out",
            cursor: zoom > 1 ? (dragging ? "grabbing" : "grab") : "zoom-in",
          }}
          onClick={(e) => e.stopPropagation()}
        />
      </div>
      <button
        className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-gray-700 hover:bg-white"
        onClick={onClose}
        aria-label="Cerrar"
      >
        <i className="ri-close-line text-2xl" />
      </button>

      {!review ? (
        <button
          data-testid="lightbox-report"
          onClick={handleReport}
          className="absolute bottom-4 right-4 z-20 inline-flex items-center gap-2 rounded-full bg-black/60 px-5 py-2.5 text-base font-medium text-white hover:bg-black/80"
        >
          <i className="ri-flag-line" /> {reported ? "Reportado" : "Reportar"}
        </button>
      ) : (
        <p className="absolute bottom-4 left-4 z-20 hidden rounded-full bg-black/50 px-3 py-1.5 text-sm text-white sm:block">
          Amplía con + y −. Publica o rechaza la foto desde la ficha.
        </p>
      )}

      {!review && (
        <div
          className="absolute bottom-4 left-4 z-20 rounded-xl bg-white/95 p-2 shadow-lg"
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
      )}

      {title && (
        <div className="absolute left-1/2 top-4 z-20 -translate-x-1/2 rounded-full bg-black/50 px-4 py-1 text-sm text-white">
          {title}
        </div>
      )}

      <div
        className="absolute right-4 top-20 z-20 flex flex-col items-center gap-1 rounded-full bg-black/60 p-1.5 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => changeZoom(0.5)}
          disabled={zoom >= 4}
          className="flex h-8 w-8 items-center justify-center rounded-full text-lg hover:bg-white/20 disabled:opacity-30"
          aria-label="Acercar"
          title="Acercar"
        >
          <i className="ri-add-line" />
        </button>
        <span className="text-[10px] font-medium">{Math.round(zoom * 100)}%</span>
        <button
          type="button"
          onClick={() => changeZoom(-0.5)}
          disabled={zoom <= 1}
          className="flex h-8 w-8 items-center justify-center rounded-full text-lg hover:bg-white/20 disabled:opacity-30"
          aria-label="Alejar"
          title="Alejar"
        >
          <i className="ri-subtract-line" />
        </button>
        <button
          type="button"
          onClick={resetZoom}
          disabled={zoom <= 1}
          className="flex h-8 w-8 items-center justify-center rounded-full text-sm hover:bg-white/20 disabled:opacity-30"
          aria-label="Restablecer zoom"
          title="Restablecer zoom"
        >
          <i className="ri-refresh-line" />
        </button>
      </div>

      {multiple && (
        <>
          <button
            className="absolute left-4 top-1/2 z-20 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm hover:bg-white/30"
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
            className="absolute right-4 top-1/2 z-20 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm hover:bg-white/30"
            data-testid="lightbox-next"
            onClick={(e) => {
              e.stopPropagation();
              go(1);
            }}
            aria-label="Siguiente"
          >
            <i className="ri-arrow-right-s-line text-3xl" />
          </button>
          <div className="absolute bottom-4 left-1/2 z-20 -translate-x-1/2 rounded-full bg-black/50 px-3 py-1 text-sm text-white">
            {i + 1} / {list.length}
          </div>
        </>
      )}


    </div>
  );
}
