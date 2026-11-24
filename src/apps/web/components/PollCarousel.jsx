import { useState } from "react";
import PollCard from "./PollCard";

/**
 * Muestra las encuestas como carrusel (una a la vez) cuando hay más de una.
 * Con una sola encuesta se muestra directamente la tarjeta.
 */
export default function PollCarousel({ polls = [], votes = {}, userId, onVote, onDelete }) {
  const [index, setIndex] = useState(0);
  const total = polls.length;
  const current = total ? ((index % total) + total) % total : 0;

  if (total === 0) return null;

  const card = (p) => (
    <PollCard
      poll={p}
      votes={votes[p.id] || []}
      userId={userId}
      onVote={onVote ? (i) => onVote(p.id, i) : undefined}
      onDelete={onDelete}
    />
  );

  if (total === 1) return card(polls[0]);

  const go = (i) => setIndex(((i % total) + total) % total);

  return (
    <div
      tabIndex={0}
      role="region"
      aria-roledescription="carrusel"
      aria-label="Encuestas"
      className="outline-none focus:ring-2 focus:ring-primary/40"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(current - 1);
        else if (e.key === "ArrowRight") go(current + 1);
      }}
    >
      <div className="relative">
        <button
          type="button"
          aria-label="Encuesta anterior"
          onClick={() => go(current - 1)}
          className="absolute -left-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white text-xl text-gray-600 shadow-md hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-200"
        >
          ‹
        </button>
        <button
          type="button"
          aria-label="Encuesta siguiente"
          onClick={() => go(current + 1)}
          className="absolute -right-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white text-xl text-gray-600 shadow-md hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-200"
        >
          ›
        </button>
        {card(polls[current])}
      </div>
      <div className="mt-3 flex items-center justify-center gap-2">
        {polls.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Ir a la encuesta ${i + 1}`}
            onClick={() => go(i)}
            className={`h-2.5 w-2.5 shrink-0 min-h-0 aspect-square rounded-full transition-colors ${i === current ? "bg-primary" : "bg-gray-300 dark:bg-gray-600"}`}
          />
        ))}
      </div>
    </div>
  );
}
