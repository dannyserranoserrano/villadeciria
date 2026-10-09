import { useEffect, useState } from "react";
import { getInfo } from "@/lib/siteApi";
import Modal from "@/components/site/Modal";

export default function Informacion() {
  const [sections, setSections] = useState([]);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    getInfo().then(setSections).catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <h1 className="text-4xl">Información</h1>
      <p className="mt-2 text-gray-600">Historia, arquitectura y gastronomía de la villa.</p>

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {sections.map((s) => (
          <button key={s.key} className="group card overflow-hidden text-left" onClick={() => setSelected(s)}>
            {s.image && (
              <div className="h-48 overflow-hidden">
                <img src={s.image} alt={s.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              </div>
            )}
            <div className="p-5">
              <h2 className="text-xl">{s.title}</h2>
              <p className="mt-2 line-clamp-3 text-sm text-gray-500">{s.description}</p>
              <span className="mt-3 inline-block text-sm text-primary">Leer más →</span>
            </div>
          </button>
        ))}
      </div>

      <Modal open={!!selected} title={selected?.title} image={selected?.image} onClose={() => setSelected(null)}>
        <p className="whitespace-pre-line">{selected?.description}</p>
      </Modal>
    </div>
  );
}
