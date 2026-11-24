import { useState } from "react";
import Modal from "@/components/site/Modal";
import { useAuthGate } from "@/lib/useAuthGate";

const MAP_DEFAULT =
  "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3000.0!2d-2.0000!3d41.5800!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xd441f0000000000%3A0x0!2sCiria%2C%20Soria!5e0!3m2!1ses!2ses!4v1678901234567!5m2!1ses!2ses";
const MAP_360 =
  "https://www.google.com/maps/embed?pb=!4v1749812740793!6m8!1m7!1sCAoSFkNJSE0wb2dLRUlDQWdJRDAyLXIyRlE.!2m2!1d41.61888117397476!2d-1.965886231627183!3f304.0992493883874!4f-24.811994254561228!5f0.4000000000000002";

export default function MapaInteractivo({ places }) {
  const points = (places || []).filter((p) => p.coords);
  const [src, setSrc] = useState(MAP_DEFAULT);
  const [show360, setShow360] = useState(false);
  const [selected, setSelected] = useState(null);
  const gate = useAuthGate();

  const selectPoint = (p) =>
    gate(() => {
      const [lat, lng] = p.coords.split(",");
      setSrc(`https://www.google.com/maps?q=${lat},${lng}&hl=es&z=17&output=embed`);
      setSelected(p);
    });

  return (
    <section id="mapa" className="py-12 md:py-20">
      <div className="container mx-auto px-4">
        <h2 className="font-pacifico mb-8 md:mb-16 text-center text-4xl">Mapa Interactivo</h2>
        <div className="flex min-h-0 flex-col overflow-hidden rounded-lg bg-white shadow-xl dark:bg-gray-800 md:min-h-[500px] md:flex-row">
          <div
            className="hidden h-[320px] flex-col justify-start overflow-y-auto bg-gray-100 p-2 dark:bg-gray-800 md:flex md:h-[500px] md:w-1/5"
              id="interestColumn"
              role="region"
              aria-label="Puntos de interés"
              tabIndex={0}
            >
              <h3 className="mb-2 text-center text-base font-bold">Puntos de Interés</h3>
              <ul className="grid grid-cols-2 gap-1 md:block">
                {points.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => selectPoint(p)}
                      className="flex w-full cursor-pointer items-center gap-1 rounded bg-white px-1 py-1 text-left text-xs shadow-sm dark:bg-gray-700 transition-colors hover:bg-primary hover:text-white md:px-2 md:py-2 md:text-sm"
                    >
                      <i className={`${p.icon || "ri-map-pin-line"} mr-1 text-base md:text-lg`} />
                      <span>{p.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          <div
            className="hidden h-[360px] items-center justify-center transition-all duration-300 md:flex md:h-[500px] md:w-4/5"
          >
            <iframe
              id="mapIframe"
              src={src}
              title="Mapa de Ciria"
              className="h-full w-full rounded-lg shadow-lg"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>

        {/* Lista de puntos en móvil (sin mapa interactivo) */}
        <div className="md:hidden">
          <ul className="space-y-2">
            {points.map((p) => {
              const [lat, lng] = (p.coords || "").split(",");
              return (
                <li key={p.id} className="card flex items-center justify-between p-3">
                  <div className="min-w-0">
                    <p className="font-medium">{p.name}</p>
                    {p.service_contact && (
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        <i className="ri-phone-line" /> {p.service_contact}
                      </p>
                    )}
                  </div>
                  {lat && lng && (
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
                      target="_blank"
                      rel="noopener"
                      className="btn btn-sm btn-outline shrink-0"
                    >
                      <i className="ri-navigation-line" /> Cómo llegar
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mb-2 mt-8 flex justify-center">
          <button
            onClick={() => setShow360(true)}
            className="flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-white px-6 py-3 font-semibold text-primary shadow-lg transition-colors hover:bg-blue-600 hover:text-white md:px-8 md:py-4"
          >
            <i className="ri-vip-crown-line text-xl" />
            <span>Explora Ciria en 360°</span>
          </button>
        </div>

        <Modal open={show360} title="Ciria en 360°" onClose={() => setShow360(false)}>
          <iframe
            src="https://www.google.com/maps/embed?pb=!4v1749812740793!6m8!1m7!1sCIHM0ogKEICAgID02-r2FQ!2m2!1d41.6188812!2d-1.9658862!3f284.68!4f85.61!5f0.4000000000000002"
            title="Ciria en 360°"
            className="h-[60vh] w-full rounded-lg"
            style={{ border: 0 }}
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
          <p className="mt-2 text-sm text-gray-500">
            Arrastra para explorar la vista 360° del pueblo.
          </p>
          <a
            href="https://www.google.com/maps/@41.6188812,-1.9658862,3a,87.4y,284.68h,85.61t/data=!3m8!1e1!3m6!1sCIHM0ogKEICAgID02-r2FQ!2e10!3e11!6shttps:%2F%2Flh3.googleusercontent.com%2Fgpms-cs-s%2FAM4Q-U82OieowXTCOPaz7S6FqQrHaMf6_AuNjJEDYiBcK4U18Xcdg8JOQBuGRBYdnOOt-ixG7kFOtqP3tNXYt6dwlXfobZwONg7jVopWL-otG6ID5cLRbLqN5E4G42d1bOJLm35OgNQ%3Dw900-h600-k-no-pi4.390000000000001-ya284.68-ro0-fo100!7i8192!8i4096?entry=ttu&g_ep=EgoyMDI2MTExOC4xIKXMDSoASAFQAw%3D%3D"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            <i className="ri-external-link-line" /> Abrir en Google Maps
          </a>
        </Modal>
      </div>

      <Modal open={!!selected} title={selected?.name} image={selected?.image} onClose={() => setSelected(null)}>
        <p>{selected?.description}</p>
        {selected?.service_contact && (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            <i className="ri-phone-line" /> {selected.service_contact}
          </p>
        )}
      </Modal>
    </section>
  );
}
