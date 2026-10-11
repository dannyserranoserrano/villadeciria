import { Link } from "react-router-dom";
import { CHANGELOG, HELP_SECTIONS } from "../helpContent";

export default function Ayuda() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 md:py-12">
      <h1 className="font-pacifico text-4xl">Ayuda</h1>
      <p className="mt-2 text-gray-600 dark:text-gray-400">
        Una guía rápida de cada parte de la web y de AppKedamos. Pulsa en cualquiera para ir a esa sección.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {HELP_SECTIONS.map((s) => {
          const content = (
            <>
              <p className="flex items-center gap-2 font-semibold text-gray-800 dark:text-gray-100">
                <i className={`${s.icon} text-primary`} /> {s.title}
              </p>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{s.text}</p>
            </>
          );
          return s.to ? (
            <Link key={s.title} to={s.to} className="card block p-4 transition-shadow hover:shadow-md">
              {content}
            </Link>
          ) : (
            <div key={s.title} className="card p-4">
              {content}
            </div>
          );
        })}
      </div>

      <h2 className="mt-10 font-pacifico text-3xl">Novedades</h2>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Lo último que hemos añadido a la web y a AppKedamos.</p>

      <div className="mt-5 space-y-6">
        {CHANGELOG.map((release) => (
          <div key={release.date}>
            <h3 className="flex items-center gap-2 text-lg">
              <i className="ri-megaphone-line text-primary" />
              <time dateTime={release.date}>
                {new Date(release.date).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })}
              </time>
            </h3>
            <ul className="mt-2 list-disc space-y-1 pl-6 text-sm text-gray-700 dark:text-gray-300">
              {release.items.map((it) => (
                <li key={it}>{it}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
