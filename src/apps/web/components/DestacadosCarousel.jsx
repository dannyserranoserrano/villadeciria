import { useEffect, useState } from "react";
import { useAuthGate } from "@/lib/useAuthGate";

export default function DestacadosCarousel({ places, onImage }) {
  const slides = (places || []).filter((p) => p.image && p.featured);
  const [index, setIndex] = useState(0);
  const total = slides.length;
  const gate = useAuthGate();

  useEffect(() => {
    if (total <= 1) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % total), 7000);
    return () => clearInterval(id);
  }, [total]);

  if (total === 0) return null;

  const go = (i) => setIndex(((i % total) + total) % total);

  return (
    <section id="destacados" className="py-12 md:py-10">
      <div className="container mx-auto px-4">
        <h2 className="font-pacifico my-4 text-center text-4xl">Lugares Destacados</h2>
        <div
          className="relative overflow-hidden rounded-lg shadow-xl outline-none focus:ring-2 focus:ring-primary/40"
          tabIndex={0}
          role="region"
          aria-roledescription="carrusel"
          aria-label="Lugares Destacados"
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") go(index - 1);
            else if (e.key === "ArrowRight") go(index + 1);
          }}
        >
          <button
            className="absolute left-4 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-2xl text-white backdrop-blur-sm hover:bg-white/30"
            onClick={() => go(index - 1)}
            aria-label="Anterior"
          >
            ‹
          </button>
          <button
            className="absolute right-4 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-2xl text-white backdrop-blur-sm hover:bg-white/30"
            onClick={() => go(index + 1)}
            aria-label="Siguiente"
          >
            ›
          </button>

          <div
            className="flex w-full transition-transform duration-500"
            style={{ transform: `translateX(-${index * 100}%)` }}
          >
            {slides.map((p, i) => (
              <div
                key={p.id}
                className="w-full shrink-0 cursor-pointer"
                onClick={() =>
                  gate(() =>
                    onImage({
                      src: p.image,
                      alt: p.name,
                      title: p.name,
                      desc: p.description,
                      images: slides.map((s) => s.image),
                      index: i,
                    }),
                  )
                }
              >
                <div className="relative h-[320px] md:h-[500px]">
                  <img src={p.image} alt={p.name} className="h-full w-full object-cover object-[center_30%]" />
                  <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/70 to-transparent px-4 pt-4 pb-10 sm:px-6 sm:pt-6 sm:pb-12 md:px-10 md:pt-10 md:pb-16">
                    <h3 className="mb-1 text-xl font-bold text-white sm:mb-2 sm:text-2xl md:text-3xl">{p.name}</h3>
                    <p className="mb-2 line-clamp-3 text-sm text-white sm:mb-4 sm:text-base md:text-lg">{p.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 space-x-2">
            {slides.map((_, i) => (
              <button
                key={i}
                onClick={() => go(i)}
                aria-label={`Ir al slide ${i + 1}`}
                className={`h-3 w-3 shrink-0 min-h-0 rounded-full ${i === index ? "bg-white" : "bg-white/50"}`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}