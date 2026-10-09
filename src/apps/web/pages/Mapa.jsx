import { useEffect, useState } from "react";
import { getPlaces } from "@/lib/siteApi";
import Modal from "@/components/site/Modal";

export default function Mapa() {
  const [places, setPlaces] = useState([]);
  const [coords, setCoords] = useState("41.6179,-1.9667");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    getPlaces()
      .then((p) => {
        setPlaces(p);
        const first = p.find((x) => x.coords);
        if (first) setCoords(first.coords);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <h1 className="text-4xl">Mapa</h1>
      <p className="mt-2 text-gray-600">Puntos de interés de la villa.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <iframe
            title="Mapa de Ciria"
            className="h-[500px] w-full rounded-lg shadow-md"
            src={`https://maps.google.com/maps?q=${encodeURIComponent(coords)}&z=15&output=embed`}
            loading="lazy"
          />
        </div>
        <div className="space-y-2">
          {places.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                if (p.coords) setCoords(p.coords);
                setSelected(p);
              }}
              className="flex w-full items-center gap-3 rounded-lg border border-gray-100 bg-white p-3 text-left shadow-sm hover:border-primary"
            >
              {p.icon && <i className={`${p.icon} text-xl text-primary`} />}
              <div>
                <p className="text-sm font-medium text-gray-800">{p.name}</p>
                {p.tags?.length > 0 && <p className="text-xs text-gray-400">{p.tags.join(" · ")}</p>}
              </div>
            </button>
          ))}
        </div>
      </div>

      <Modal open={!!selected} title={selected?.name} image={selected?.image} onClose={() => setSelected(null)}>
        <p>{selected?.description}</p>
        {selected?.service_contact && (
          <p className="text-sm text-gray-500">
            <i className="ri-phone-line" /> {selected.service_contact}
          </p>
        )}
      </Modal>
    </div>
  );
}
