import { useEffect, useState } from "react";
import { getPlaces } from "@/lib/siteApi";
import Modal from "@/components/site/Modal";

export default function Servicios() {
  const [servicios, setServicios] = useState([]);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    getPlaces()
      .then((p) => setServicios(p.filter((x) => x.service_contact || x.tags?.includes("servicio"))))
      .catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <h1 className="text-4xl">Servicios</h1>
      <p className="mt-2 text-gray-600">Salud, comercios y otros servicios del municipio.</p>

      {servicios.length === 0 && <p className="mt-8 text-gray-400">No hay servicios registrados.</p>}

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {servicios.map((s) => (
          <button key={s.id} className="group card overflow-hidden text-left" onClick={() => setSelected(s)}>
            {s.image && (
              <div className="h-40 overflow-hidden">
                <img src={s.image} alt={s.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              </div>
            )}
            <div className="p-5">
              <h2 className="flex items-center gap-2 text-lg">
                {s.icon && <i className={`${s.icon} text-primary`} />} {s.name}
              </h2>
              <p className="mt-2 line-clamp-2 text-sm text-gray-500">{s.description}</p>
            </div>
          </button>
        ))}
      </div>

      <Modal open={!!selected} title={selected?.name} image={selected?.image} onClose={() => setSelected(null)}>
        <p>{selected?.description}</p>
        {selected?.service_contact && (
          <p className="text-sm text-gray-600">
            <i className="ri-phone-line" /> {selected.service_contact}
          </p>
        )}
      </Modal>
    </div>
  );
}
