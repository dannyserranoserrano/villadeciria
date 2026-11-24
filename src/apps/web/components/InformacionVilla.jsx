import { useState } from "react";
import Modal from "@/components/site/Modal";
import { useAuthGate } from "@/lib/useAuthGate";

import { Link } from "react-router-dom";

const ICONS = {
  historia: "ri-history-line",
  arquitectura: "ri-building-4-line",
  gastronomia: "ri-goblet-line",
  archivos: "ri-archive-2-line",
};

export default function InformacionVilla({ info }) {
  const [selected, setSelected] = useState(null);
  const gate = useAuthGate();
  const sections = ["historia", "arquitectura", "gastronomia"]
    .map((k) => (info || []).find((s) => s.key === k) || { key: k, title: k })
    .filter(Boolean);

  return (
    <section id="informacion" className="py-12 md:py-20">
      <div className="container mx-auto px-4">
        <h2 className="font-pacifico mb-8 md:mb-16 text-center text-4xl">Información de la Villa</h2>
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          {sections.map((s) => (
            <div key={s.key} className="contents">
              <div className="rounded-lg bg-white p-6 shadow-md transition-shadow hover:shadow-xl dark:bg-gray-800 md:p-8">
                <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 md:h-20 md:w-20">
                  <i className={`${ICONS[s.key] || "ri-information-line"} ri-2x text-primary`} />
                </div>
                <h3 className="mb-4 text-center text-xl font-bold md:text-2xl">{s.title}</h3>
                <p className="mb-6 line-clamp-3 text-sm text-gray-700 dark:text-gray-300 md:text-base">{s.description}</p>
                <div className="text-center">
                  <button
                    onClick={() => gate(() => setSelected(s))}
                    className="mx-auto flex items-center justify-center whitespace-nowrap font-medium text-primary hover:text-blue-700"
                  >
                    Leer más
                    <span className="ml-1 flex h-5 w-5 items-center justify-center">
                      <i className="ri-arrow-right-line" />
                    </span>
                  </button>
                </div>
              </div>
              {s.key === "historia" && (
                <div className="rounded-lg bg-white p-6 shadow-md transition-shadow hover:shadow-xl dark:bg-gray-800 md:p-8">
                  <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 md:h-20 md:w-20">
                    <i className={`${ICONS.archivos} ri-2x text-primary`} />
                  </div>
                  <h3 className="mb-4 text-center text-xl font-bold md:text-2xl">Archivos históricos</h3>
                  <p className="mb-6 line-clamp-3 text-sm text-gray-700 dark:text-gray-300 md:text-base">
                    Expedientes, cartografía histórica y documentos antiguos de Ciria: Catastro de
                    Ensenada (1752), vuelo fotogramétrico y otros archivos del Simancas.
                  </p>
                  <div className="text-center">
                    <Link
                      to="/historia"
                      className="mx-auto flex items-center justify-center whitespace-nowrap font-medium text-primary hover:text-blue-700"
                    >
                      Explorar archivos
                      <span className="ml-1 flex h-5 w-5 items-center justify-center">
                        <i className="ri-arrow-right-line" />
                      </span>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-8 text-center">
        <button type="button" onClick={() => window.dispatchEvent(new Event("open-ai-assistant"))} className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-medium text-primary hover:bg-primary/20">
          <i className="ri-chat-3-line" /> ¿Tienes dudas sobre la historia del pueblo? Pregúntale al asistente
        </button>
      </div>

      <Modal open={!!selected} title={selected?.title} image={selected?.image} onClose={() => setSelected(null)}>
        <p className="whitespace-pre-line text-base leading-relaxed">{selected?.description}</p>
        <button
          type="button"
          onClick={() => {
            if (!selected?.description) return;
            try {
              window.speechSynthesis.cancel();
              const u = new SpeechSynthesisUtterance(selected.description);
              u.lang = "es-ES";
              u.rate = 0.95;
              window.speechSynthesis.speak(u);
            } catch {}
          }}
          className="btn btn-outline mt-3"
        >
          <i className="ri-volume-up-line" /> Leer en voz alta
        </button>
      </Modal>
    </section>
  );
}
