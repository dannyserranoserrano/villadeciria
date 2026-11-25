import { createPortal } from "react-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import BackButton from "@/components/layout/BackButton";
import SpeechButton from "@/components/site/SpeechButton";
import { historicalDocuments } from "@/data/historicalDocuments";

// Renderizador mínimo de Markdown (negrita, cursiva, listas, encabezados, notas).
function SimpleMarkdown({ text, highlight = "" }) {
  const blocks = useMemo(() => {
    const lines = (text || "").split("\n");
    const out = [];
    let list = [];
    const flushList = () => {
      if (list.length) {
        out.push({ type: "ul", items: list });
        list = [];
      }
    };
    for (const raw of lines) {
      const line = raw.trimEnd();
      if (!line.trim()) {
        flushList();
        continue;
      }
      if (line.startsWith("### ")) {
        flushList();
        out.push({ type: "h3", text: line.slice(4) });
        continue;
      }
      if (line.startsWith("## ")) {
        flushList();
        out.push({ type: "h2", text: line.slice(3) });
        continue;
      }
      if (line.startsWith("# ")) {
        flushList();
        out.push({ type: "h1", text: line.slice(2) });
        continue;
      }
      if (/^[-*]\s+/.test(line)) {
        list.push(line.replace(/^[-*]\s+/, ""));
        continue;
      }
      flushList();
      out.push({ type: "p", text: line });
    }
    flushList();
    return out;
  }, [text]);

  const renderInline = (s) => {
    // Split by **bold** and *italic* / *[note]*
    const parts = s.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
    return parts.map((p, i) => {
      if (p.startsWith("**") && p.endsWith("**")) {
        return <strong key={i}>{p.slice(2, -2)}</strong>;
      }
      if (p.startsWith("*") && p.endsWith("*")) {
        const inner = p.slice(1, -1);
        const isNote = inner.startsWith("[") && inner.endsWith("]");
        return (
          <em key={i} className={isNote ? "text-gray-500 dark:text-gray-400 not-italic" : ""}>
            {inner}
          </em>
        );
      }
      // highlight search
      if (highlight) {
        const idx = p.toLowerCase().indexOf(highlight.toLowerCase());
        if (idx !== -1) {
          return (
            <span key={i}>
              {p.slice(0, idx)}
              <mark className="bg-yellow-200 dark:bg-yellow-700">{p.slice(idx, idx + highlight.length)}</mark>
              {p.slice(idx + highlight.length)}
            </span>
          );
        }
      }
      return <span key={i}>{p}</span>;
    });
  };

  return (
    <div className="space-y-3 leading-relaxed">
      {blocks.map((b, i) => {
        if (b.type === "h1") return <h1 key={i} className="font-pacifico text-3xl mt-6 mb-2">{renderInline(b.text)}</h1>;
        if (b.type === "h2") return <h2 key={i} className="text-2xl font-bold mt-5 mb-2">{renderInline(b.text)}</h2>;
        if (b.type === "h3") return <h3 key={i} className="text-xl font-semibold mt-4 mb-1">{renderInline(b.text)}</h3>;
        if (b.type === "ul") return (
          <ul key={i} className="list-disc pl-6 space-y-1">
            {b.items.map((it, j) => <li key={j}>{renderInline(it)}</li>)}
          </ul>
        );
        return <p key={i} className="whitespace-pre-line">{renderInline(b.text)}</p>;
      })}
    </div>
  );
}

export default function HistoricalArchive() {
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [mode, setMode] = useState("diplomatic"); // 'diplomatic' | 'modern'
  const [query, setQuery] = useState("");
  const [zoom, setZoom] = useState(1);
  const [catFilter, setCatFilter] = useState("all");
  const [periodFilter, setPeriodFilter] = useState("all");
  const [viewMode, setViewMode] = useState("cards"); // 'cards' | 'rows'
  const imgContainerRef = useRef(null);
  const fsOverlayRef = useRef(null);
  const fsScrollRef = useRef(null);
  const dragRef = useRef({ dragging: false, startX: 0, startY: 0, scrollLeft: 0, scrollTop: 0 });
  const [isFs, setIsFs] = useState(false);
  // Al abrir el visor, intentar fullscreen nativo (si el navegador lo permite).
  // Si el navegador sale del fullscreen, el overlay CSS sigue visible.
  useEffect(() => {
    if (isFs && fsOverlayRef.current && !document.fullscreenElement) {
      fsOverlayRef.current.requestFullscreen?.().catch(() => {});
    }
  }, [isFs]);

  const doc = selectedDoc;
  const hasText = useMemo(
    () =>
      Boolean(
        doc?.pages?.some((p) => (p.text || "").trim()) ||
          (doc?.modernText || "").trim() ||
          (doc?.diplomaticText || "").trim(),
      ),
    [doc],
  );

  const filteredPages = useMemo(() => {
    if (!doc) return [];
    if (!query.trim()) return doc.pages;
    const q = query.toLowerCase();
    return doc.pages.filter((p) => (p.text || "").toLowerCase().includes(q));
  }, [doc, query]);

  // Al buscar, solo se muestran/navegan las páginas con coincidencias.
  const visiblePages = useMemo(() => {
    if (!doc) return [];
    return query.trim() ? filteredPages : doc.pages;
  }, [doc, query, filteredPages]);

  const displayPage = visiblePages[pageIndex] || visiblePages[0] || doc?.pages?.[0] || null;

  // Texto que se lee en voz alta según la vista: transcripción de la página
  // actual o lectura moderna completa.
  const speechText =
    mode === "modern"
      ? doc?.modernText || ""
      : displayPage?.text || doc?.modernText || "";

  const goPrev = () => setPageIndex((i) => Math.max(0, i - 1));
  const goNext = () => setPageIndex((i) => Math.min((visiblePages.length || 1) - 1, i + 1));

  useEffect(() => {
    const keyHandler = (e) => {
      if (!isFs) return;
      if (e.key === "Escape") {
        setIsFs(false);
        if (document.fullscreenElement) document.exitFullscreen?.();
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setPageIndex((i) => Math.max(0, i - 1));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setPageIndex((i) => Math.min((visiblePages.length || 1) - 1, i + 1));
      }
    };
    document.addEventListener("keydown", keyHandler, true);
    return () => {
      document.removeEventListener("keydown", keyHandler, true);
    };
  }, [isFs, visiblePages.length]);

  // Arrastrar para desplazar el documento en pantalla completa (ratón o dedo).
  const onFsPointerDown = (e) => {
    const el = fsScrollRef.current;
    if (!el) return;
    dragRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      scrollLeft: el.scrollLeft,
      scrollTop: el.scrollTop,
    };
    el.setPointerCapture?.(e.pointerId);
  };
  const onFsPointerMove = (e) => {
    const el = fsScrollRef.current;
    if (!el || !dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    el.scrollLeft = dragRef.current.scrollLeft - dx;
    el.scrollTop = dragRef.current.scrollTop - dy;
  };
  const onFsPointerUp = (e) => {
    dragRef.current.dragging = false;
    fsScrollRef.current?.releasePointerCapture?.(e.pointerId);
  };

  // Gallery view
  if (!doc) {
    const categories = [
      { key: "all", label: "Todos" },
      { key: "manuscrito", label: "Manuscritos" },
      { key: "impreso", label: "Impresos" },
      { key: "transcripcion", label: "Transcripciones" },
      { key: "cartografia", label: "Cartografía" },
      { key: "estudio", label: "Estudios e índices" },
    ];
    const periods = [
      { key: "all", label: "Todos" },
      { key: "siglo XV", label: "Siglo XV" },
      { key: "siglo XVI", label: "Siglo XVI" },
      { key: "siglo XVII", label: "Siglo XVII" },
      { key: "siglo XVIII", label: "Siglo XVIII" },
    ];
    const catLabel = (c) =>
      c === "manuscrito" ? "Manuscrito" : c === "impreso" ? "Impreso" : c === "transcripcion" ? "Transcripción" : c === "cartografia" ? "Cartografía" : c === "estudio" ? "Estudio" : "Documento";

    const visibleDocs = historicalDocuments.filter((d) => {
      if (catFilter !== "all" && d.category !== catFilter) return false;
      if (catFilter === "manuscrito" && periodFilter !== "all" && d.period !== periodFilter) return false;
      return true;
    });

    // Cuando se muestra "Todos", agrupar por categoría para que no queden mezclados.
    const grouped = catFilter === "all"
      ? categories.filter((c) => c.key !== "all").map((c) => ({
          key: c.key,
          label: c.label,
          docs: visibleDocs.filter((d) => d.category === c.key),
        })).filter((g) => g.docs.length)
      : [{ key: catFilter, label: categories.find((c) => c.key === catFilter)?.label || "Documentos", docs: visibleDocs }];

    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <BackButton fallback="/" />
        <h1 className="font-pacifico text-4xl mb-2">Archivos históricos de Ciria</h1>
        <p className="text-gray-600 dark:text-gray-400 mb-4">
          Documentos históricos para que puedas leerlos y disfrutarlos. Pulsa sobre un documento para abrirlo.
        </p>

        {/* Filtros de categoría */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {categories.map((c) => (
            <button
              key={c.key}
              onClick={() => { setCatFilter(c.key); setPeriodFilter("all"); }}
              className={`btn btn-sm ${catFilter === c.key ? "btn-primary" : "btn-outline"}`}
            >
              {c.label}
            </button>
          ))}
          {/* Selector de vista */}
          <div className="ml-auto flex gap-1">
            <button
              onClick={() => setViewMode("cards")}
              className={`btn btn-xs ${viewMode === "cards" ? "btn-primary" : "btn-outline"}`}
              title="Vista de tarjetas"
            >
              <i className="ri-grid-fill" />
            </button>
            <button
              onClick={() => setViewMode("rows")}
              className={`btn btn-xs ${viewMode === "rows" ? "btn-primary" : "btn-outline"}`}
              title="Vista compacta en filas"
            >
              <i className="ri-list-check" />
            </button>
          </div>
        </div>

        {/* Filtro por periodo (solo manuscritos) */}
        {catFilter === "manuscrito" && (
          <div className="mb-6 flex flex-wrap gap-2">
            {periods.map((p) => (
              <button
                key={p.key}
                onClick={() => setPeriodFilter(p.key)}
                className={`btn btn-xs ${periodFilter === p.key ? "btn-primary" : "btn-outline"}`}
              >
                {p.label}
              </button>
            ))}
          </div>
        )}

        <div className="mb-6 rounded-lg bg-primary/10 p-4 text-sm">
          <i className="ri-list-check mr-1 text-primary" />
          <Link to="/historia/indice" className="font-semibold text-primary hover:underline">
            Índice onomástico y toponímico de Ciria (101 entradas)
          </Link>
          <span className="ml-1 text-gray-600 dark:text-gray-400">
            — busca personas, lugares, instituciones y cargos mencionados en los documentos.
          </span>
        </div>

        {viewMode === "cards" ? (
          <div className="space-y-8">
            {grouped.map((g) => (
              <div key={g.key}>
                {catFilter === "all" && (
                  <h2 className="mb-3 text-lg font-semibold text-primary">{g.label}</h2>
                )}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {g.docs.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => { setSelectedDoc(d); setPageIndex(0); setQuery(""); setMode("diplomatic"); }}
                      className="card flex flex-col overflow-hidden text-left transition-shadow hover:shadow-xl aspect-square"
                      style={{ maxHeight: 410 }}
                    >
                      <img src={d.cover} alt={d.title} className="h-40 w-full object-cover" loading="lazy" />
                      <div className="flex flex-1 flex-col p-3">
                        <div className="mb-1 flex items-center gap-2">
                          <span className="rounded bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                            {catLabel(d.category)}
                          </span>
                          {d.year && <span className="text-xs text-gray-500">{d.year}</span>}
                        </div>
                        <h3 className="line-clamp-2 text-base font-bold leading-tight">{d.title}</h3>
                        <p className="mt-1 line-clamp-1 text-xs text-gray-500 dark:text-gray-400">{d.subtitle}</p>
                        <p className="mt-1 line-clamp-2 text-xs text-gray-600 dark:text-gray-300">{d.description}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {visibleDocs.length === 0 && <p className="text-gray-500">No hay documentos en esta categoría.</p>}
          </div>
        ) : (
          <div className="space-y-2">
            {visibleDocs.map((d) => (
              <button
                key={d.id}
                onClick={() => { setSelectedDoc(d); setPageIndex(0); setQuery(""); setMode("diplomatic"); }}
                className="card flex w-full items-center gap-3 p-2 text-left transition-shadow hover:shadow-md"
              >
                <img src={d.cover} alt={d.title} className="h-12 w-12 shrink-0 rounded object-cover" loading="lazy" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                      {catLabel(d.category)}
                    </span>
                    {d.year && <span className="text-xs text-gray-500">{d.year}</span>}
                  </div>
                  <h3 className="truncate text-sm font-semibold">{d.title}</h3>
                </div>
                <i className="ri-arrow-right-line shrink-0 text-gray-400" />
              </button>
            ))}
            {visibleDocs.length === 0 && <p className="text-gray-500">No hay documentos en esta categoría.</p>}
          </div>
        )}

      </div>
    );
  }

  return (
    <>
    <div className="mx-auto max-w-7xl px-4 py-8">
      <BackButton onClick={() => setSelectedDoc(null)} />
      <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
        <div>
          <h1 className="font-pacifico text-3xl md:text-4xl mb-2">{doc.title}</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">{doc.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {hasText && (
            <>
              <button
                onClick={() => setMode("diplomatic")}
                className={`btn btn-sm ${mode === "diplomatic" ? "btn-primary" : "btn-outline"}`}
              >
                Transcripción semidiplomática
              </button>
              <button
                onClick={() => setMode("modern")}
                className={`btn btn-sm ${mode === "modern" ? "btn-primary" : "btn-outline"}`}
              >
                Lectura moderna
              </button>
            </>
          )}
          {hasText && speechText.trim() && (
            <SpeechButton
              id={`hist-${doc.id}-${mode}-${mode === "modern" ? "modern" : displayPage?.fotograma || pageIndex}`}
              text={speechText}
              className="btn btn-sm btn-outline"
            />
          )}
          {doc.pdfUrl && (
            <a href={doc.pdfUrl} download className="btn btn-sm btn-outline">
              <i className="ri-download-line" /> PDF (original)
            </a>
          )}
          {doc.pdfModernUrl && (
            <a href={doc.pdfModernUrl} download className="btn btn-sm btn-outline">
              <i className="ri-download-line" /> PDF (lectura moderna)
            </a>
          )}
          <button onClick={() => window.print()} className="btn btn-sm btn-outline">
            <i className="ri-printer-line" /> Imprimir
          </button>
        </div>
      </div>

      {/* Acceso al asistente */}
      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-lg bg-primary/10 px-4 py-2 text-sm">
        <i className="ri-chat-3-line text-primary" />
        <span>¿Quieres saber más sobre este documento? Pregúntale al</span>
        <button type="button" onClick={() => window.dispatchEvent(new Event("open-ai-assistant"))} className="font-semibold text-primary hover:underline">asistente de Ciria</button>.
      </div>

      {/* Datos destacados */}
      <details className="card mb-4 p-4">
        <summary className="cursor-pointer font-semibold">Datos destacados del documento</summary>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 md:grid-cols-3">
          {doc.destacados.map((d, i) => (
            <div key={i} className="rounded bg-gray-50 p-2 dark:bg-gray-800">
              <div className="text-xs uppercase text-gray-500">{d.label}</div>
              <div className="text-sm font-medium">{d.value}</div>
            </div>
          ))}
        </div>
      </details>

      {/* Búsqueda (solo documentos con texto) */}
      {hasText && (
        <div className="mb-4">
          <input
            type="search"
            placeholder="Buscar en el documento…"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPageIndex(0); }}
            className="input w-full md:w-1/2"
          />
          {query.trim() && (
            <p className="mt-1 text-sm text-gray-500">
              {filteredPages.length} página(s) con coincidencias.
            </p>
          )}
        </div>
      )}

      {mode === "diplomatic" || !hasText ? (
        <div className={hasText && (displayPage.text || doc.modernText) ? "grid gap-4 md:grid-cols-2" : ""}>
          {/* Imagen */}
          <div className="card p-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">{displayPage.label || `Fotograma ${displayPage.fotograma} — ${displayPage.title}`}</span>
              <div className="flex items-center gap-1">
                <button onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))} className="btn btn-xs btn-outline">−</button>
                <span className="text-xs font-medium w-12 text-center">{Math.round(zoom * 100)}%</span>
                <button onClick={() => setZoom(1)} className="btn btn-xs btn-outline">Reset</button>
                <button onClick={() => setZoom((z) => Math.min(3, z + 0.25))} className="btn btn-xs btn-outline">+</button>
                {displayPage.pdf && (
                  <a href={displayPage.pdf} download className="btn btn-xs btn-outline" title="Descargar PDF de esta hoja">
                    <i className="ri-download-line" /> PDF
                  </a>
                )}
              </div>
            </div>
            <div
              ref={imgContainerRef}
              id="hist-img-container"
              className="relative overflow-auto max-h-[70vh] bg-gray-100 dark:bg-gray-900 rounded"
            >
              <img
                src={displayPage.image}
                alt={`Fotograma ${displayPage.fotograma}`}
                onClick={() => setIsFs(true)}
                style={{ transform: `scale(${zoom})`, transformOrigin: "top left" }}
                className="block cursor-zoom-in"
              />
              {/* Icono de pantalla completa en la esquina superior derecha */}
              <button
                type="button"
                onClick={() => setIsFs(true)}
                className="absolute top-2 right-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                aria-label="Pantalla completa"
                title="Pantalla completa"
              >
                <i className="ri-fullscreen-line" />
              </button>
            </div>
            <div className="flex items-center justify-between mt-2">
              <button onClick={goPrev} disabled={pageIndex === 0} className="btn btn-sm btn-outline">‹ Anterior</button>
              <span className="text-sm">{pageIndex + 1} / {visiblePages.length}</span>
              <button onClick={goNext} disabled={pageIndex >= visiblePages.length - 1} className="btn btn-sm btn-outline">Siguiente ›</button>
            </div>
            {/* Miniaturas */}
            <div className="mt-2 flex gap-1 overflow-x-auto pb-1">
              {visiblePages.map((p, i) => (
                <button
                  key={p.fotograma}
                  onClick={() => setPageIndex(i)}
                  className={`shrink-0 border-2 rounded ${i === pageIndex ? "border-primary" : "border-transparent"}`}
                >
                  <img src={p.image} alt={`Fotograma ${p.fotograma}`} className="h-16 w-auto" loading="lazy" />
                </button>
              ))}
            </div>
          </div>
          {/* Texto (solo documentos transcritos) */}
          {hasText && (displayPage.text || doc.modernText) && (
            <div className="card relative min-h-0 bg-amber-50/40 dark:bg-gray-800">
              <div className="overflow-auto p-4 md:absolute md:inset-0">
                <h3 className="font-semibold mb-2">{displayPage.title}</h3>
                <SimpleMarkdown text={displayPage.text || doc.modernText} highlight={query} />
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="card p-6 overflow-auto max-h-[80vh] bg-amber-50/40 dark:bg-gray-800">
          <SimpleMarkdown text={doc.modernText} highlight={query} />
        </div>
      )}

      {doc.sourceUrl && (
        <p className="mt-4 text-sm">
          <a href={doc.sourceUrl} target="_blank" rel="noopener" className="text-primary hover:underline">
            <i className="ri-external-link-line" /> Ver fuente original
          </a>
        </p>
      )}
      {hasText && (
        <p className="mt-6 text-xs text-gray-500 dark:text-gray-400">
          Transcripción semidiplomática: conserva la ortografía y abreviaturas originales; [?] marca lecturas
          dudosas y [...] los pasajes ilegibles. El documento original está incompleto (termina en la pregunta 33.ª).
        </p>
      )}
    </div>
    {isFs && createPortal(
      <div
        ref={fsOverlayRef}
        className="fixed inset-0 z-[9999] bg-black"
        style={{ overscrollBehavior: "contain" }}
      >
        <div
          ref={fsScrollRef}
          className="h-full w-full overflow-auto cursor-grab select-none active:cursor-grabbing"
          style={{ touchAction: "none" }}
          onPointerDown={onFsPointerDown}
          onPointerMove={onFsPointerMove}
          onPointerUp={onFsPointerUp}
          onPointerCancel={onFsPointerUp}
        >
          <img
            src={displayPage.image}
            alt={`Fotograma ${displayPage.fotograma}`}
            draggable={false}
            style={zoom !== 1 ? { width: `${zoom * 100}%`, maxWidth: "none", height: "auto" } : undefined}
            className={`mx-auto block ${zoom === 1 ? "max-w-full max-h-full object-contain" : ""}`}
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setIsFs(false);
            if (document.fullscreenElement) document.exitFullscreen?.();
          }}
          className="absolute top-4 right-4 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-white/30 text-white shadow-lg hover:bg-white/50"
          aria-label="Salir de pantalla completa"
          title="Salir de pantalla completa"
        >
          <i className="ri-fullscreen-exit-line text-2xl" />
        </button>
        {/* Navegación entre páginas en pantalla completa */}
        <button
          type="button"
          onClick={goPrev}
          disabled={pageIndex === 0}
          className="absolute left-3 top-1/2 -translate-y-1/2 z-20 flex h-12 w-12 items-center justify-center rounded-full bg-white/30 text-white shadow-lg hover:bg-white/50 disabled:opacity-30"
          aria-label="Página anterior"
        >
          <i className="ri-arrow-left-s-line text-2xl" />
        </button>
        <button
          type="button"
          onClick={goNext}
          disabled={pageIndex >= visiblePages.length - 1}
          className="absolute right-3 top-1/2 -translate-y-1/2 z-20 flex h-12 w-12 items-center justify-center rounded-full bg-white/30 text-white shadow-lg hover:bg-white/50 disabled:opacity-30"
          aria-label="Página siguiente"
        >
          <i className="ri-arrow-right-s-line text-2xl" />
        </button>
        {/* Controles de zoom en pantalla completa */}
        <div className="absolute bottom-16 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-white">
          <button type="button" onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/20">−</button>
          <span className="w-12 text-center text-xs font-medium">{Math.round(zoom * 100)}%</span>
          <button type="button" onClick={() => setZoom(1)} className="rounded-full px-2 py-1 text-xs hover:bg-white/20">Reset</button>
          <button type="button" onClick={() => setZoom((z) => Math.min(3, z + 0.25))} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/20">+</button>
        </div>
        <span className="absolute bottom-4 left-1/2 z-20 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-sm text-white">
          {displayPage.label || `Fotograma ${displayPage.fotograma}`} · {pageIndex + 1} / {visiblePages.length}
        </span>
      </div>,
      document.body
    )}
    </>
  );
}