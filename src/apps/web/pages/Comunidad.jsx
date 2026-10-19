import { useEffect, useState } from "react";
import { getCommunityLinks } from "@/lib/siteApi";
import BackButton from "@/components/layout/BackButton";

export default function Comunidad() {
  const [links, setLinks] = useState([]);

  useEffect(() => {
    getCommunityLinks(true).then(setLinks).catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:py-12">
      <BackButton />
      <h1 className="font-pacifico text-4xl">Comunidad</h1>
      <p className="mt-2 text-gray-600 dark:text-gray-500">Únete a los grupos y canales de Villa de Ciria.</p>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {links.map((l) => (
          <div key={l.id} className="card p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300">
                <i className={`${l.icon || "ri-whatsapp-line"} text-2xl`} />
              </span>
              <h3 className="text-lg">{l.name}</h3>
            </div>
            <p className="mt-3 text-sm text-gray-500 dark:text-gray-500">{l.description}</p>
            <div className="mt-4">
              {l.url ? (
                <a href={l.url} target="_blank" rel="noopener" className="btn btn-success">
                  <i className="ri-whatsapp-line" /> Unirse
                </a>
              ) : (
                <span className="text-sm text-gray-500">Sin enlace de invitación</span>
              )}
            </div>
          </div>
        ))}
        {links.length === 0 && <p className="text-gray-500">Aún no hay grupos.</p>}
      </div>

      <p className="mt-8 text-sm text-gray-500 dark:text-gray-500">
        ¿Falta un grupo? Escríbenos a <a href="mailto:villadeciria@gmail.com" className="text-primary underline">villadeciria@gmail.com</a> y lo añadimos.
      </p>
    </div>
  );
}
