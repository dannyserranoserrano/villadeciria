import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CHANGELOG, HELP_SECTIONS } from "../helpContent";
import { MANUAL } from "../manualContent";
import BackButton from "@/components/layout/BackButton";

const TABS = [
  { id: "manual", label: "Manual de uso", icon: "ri-book-open-line" },
  { id: "guia", label: "Guía", icon: "ri-list-check-2" },
  { id: "novedades", label: "Novedades", icon: "ri-megaphone-line" },
];

// Paso del manual plegado por defecto; se despliega al pulsarlo.
function Step({ s }) {
  const [open, setOpen] = useState(false);
  return (
    <li>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-start gap-3 rounded-lg px-1 py-1.5 text-left transition-colors hover:bg-gray-50 dark:hover:bg-gray-800"
      >
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-primary dark:border-gray-700 dark:bg-gray-800">
          <i className={s.i || "ri-check-line"} />
        </span>
        <span className={`flex-1 text-sm text-gray-700 dark:text-gray-200 ${open ? "" : "truncate"}`}>{s.t}</span>
        <i className={`ri-arrow-down-s-line mt-0.5 text-lg text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
    </li>
  );
}

function Novedades({ releases }) {
  if (!releases.length) return <p className="text-gray-500 dark:text-gray-400">No hay resultados.</p>;
  return (
    <div className="space-y-6">
      {releases.map((release) => (
        <div key={release.date}>
          <h4 className="flex items-center gap-2 text-base font-semibold text-gray-800 dark:text-gray-100">
            <i className="ri-megaphone-line text-primary" />
            <time dateTime={release.date}>
              {new Date(release.date).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })}
            </time>
          </h4>
          <ul className="mt-2 list-disc space-y-1 pl-6 text-sm text-gray-700 dark:text-gray-300">
            {release.items.map((it) => (
              <li key={it}>{it}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export default function Ayuda() {
  const [tab, setTab] = useState("manual");
  const [q, setQ] = useState("");
  const term = q.trim().toLowerCase();

  const manual = useMemo(() => {
    if (!term) return MANUAL;
    return MANUAL.filter(
      (it) => it.title.toLowerCase().includes(term) || it.steps.some((s) => s.t.toLowerCase().includes(term)),
    );
  }, [term]);

  const guia = useMemo(() => {
    if (!term) return HELP_SECTIONS;
    return HELP_SECTIONS.filter((s) => `${s.title} ${s.text} ${s.howto || ""}`.toLowerCase().includes(term));
  }, [term]);

  const novedades = useMemo(() => {
    if (!term) return CHANGELOG;
    return CHANGELOG.filter((r) => r.items.some((i) => i.toLowerCase().includes(term)));
  }, [term]);

  const empty = <p className="mt-6 text-gray-500 dark:text-gray-400">No hay resultados para «{q}».</p>;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 md:py-12">
      <BackButton />
      <h1 className="font-pacifico text-4xl">Ayuda</h1>
      <p className="mt-2 text-gray-600 dark:text-gray-400">
        Manual paso a paso con capturas reales, guía de cada sección y novedades de la web.
      </p>

      <nav className="mt-6 flex gap-1 overflow-x-auto pb-1" aria-label="Secciones de ayuda">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            data-testid={`help-tab-${t.id}`}
            className={`btn whitespace-nowrap ${tab === t.id ? "btn-primary" : "btn-outline"}`}
          >
            <i className={t.icon} /> {t.label}
          </button>
        ))}
      </nav>

      <div className="relative mt-4">
        <i className="ri-search-line pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
        <input
          className="input pl-9"
          data-testid="help-search"
          aria-label="Buscar en la ayuda"
          placeholder={
            tab === "manual" ? "Buscar en el manual…" : tab === "guia" ? "Buscar en la guía…" : "Buscar en las novedades…"
          }
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {tab === "manual" &&
        (manual.length === 0 ? (
          empty
        ) : (
          <div className="mt-6 space-y-4">
            {manual.map((it) => (
              <section key={it.id} className="card p-5">
                <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900 dark:text-gray-100">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <i className={it.icon} />
                  </span>
                  {it.title}
                </h2>
                <ol className="mt-3 space-y-1">
                  {it.steps.map((s, i) => (
                    <Step key={i} s={s} />
                  ))}
                </ol>
                {it.image && (
                  <img
                    src={it.image}
                    alt={`Captura: ${it.title}`}
                    loading="lazy"
                    className="mt-4 w-full rounded-xl border border-gray-200 bg-gray-50 dark:border-gray-700"
                  />
                )}
              </section>
            ))}
          </div>
        ))}

      {tab === "guia" &&
        (guia.length === 0 ? (
          empty
        ) : (
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {guia.map((s) => {
              const content = (
                <>
                  <p className="flex items-center gap-2 font-semibold text-gray-800 dark:text-gray-100">
                    <i className={`${s.icon} text-primary`} /> {s.title}
                  </p>
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{s.text}</p>
                  {s.howto && (
                    <span className="pointer-events-none absolute left-0 right-0 top-full z-30 mt-1 block rounded-lg bg-gray-900/95 p-3 text-xs leading-relaxed text-white opacity-0 shadow-xl transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 dark:bg-black/90">
                      <i className="ri-information-line mr-1 text-primary-light" /> {s.howto}
                    </span>
                  )}
                </>
              );
              const cls = "group card relative block p-4 transition-shadow hover:shadow-md";
              return s.to ? (
                <Link key={s.title} to={s.to} className={cls}>
                  {content}
                </Link>
              ) : (
                <div key={s.title} tabIndex={0} className={cls}>
                  {content}
                </div>
              );
            })}
          </div>
        ))}

      {tab === "novedades" && (
        <div className="mt-6">
          <Novedades releases={novedades} />
        </div>
      )}
    </div>
  );
}
