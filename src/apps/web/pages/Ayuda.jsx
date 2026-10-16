import { useState } from "react";
import { Link } from "react-router-dom";
import Modal from "@/components/site/Modal";
import { CHANGELOG, HELP_SECTIONS } from "../helpContent";
import BackButton from "@/components/layout/BackButton";

function Novedades() {
  return (
    <div className="space-y-6">
      {CHANGELOG.map((release) => (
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
  const [openNews, setOpenNews] = useState(false);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 md:py-12">
      <BackButton />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-pacifico text-4xl">Ayuda</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-500">
            Una guía rápida de cada parte de la web y de AppKedamos. Pulsa en cualquiera para ir a esa sección.
          </p>
        </div>
        <button className="btn btn-outline" onClick={() => setOpenNews(true)}>
          <i className="ri-megaphone-line" /> Ver novedades
        </button>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {HELP_SECTIONS.map((s) => {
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

      <Modal open={openNews} title="Novedades" onClose={() => setOpenNews(false)}>
        <Novedades />
      </Modal>
    </div>
  );
}
