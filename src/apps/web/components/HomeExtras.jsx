import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listEvents } from "@/lib/api";
import { getStats } from "@/lib/siteApi";
import { formatDate } from "@/lib/format";

function Unit({ value, label }) {
  return (
    <div className="rounded-lg bg-white/60 px-2 py-1 text-center shadow-sm dark:bg-gray-700/40">
      <div className="text-xl font-bold text-primary">{String(value).padStart(2, "0")}</div>
      <div className="text-[10px] uppercase tracking-wide text-gray-500 dark:text-gray-400">{label}</div>
    </div>
  );
}

export default function HomeExtras({ facts = [] }) {
  const [stats, setStats] = useState(null);
  const [nextEvent, setNextEvent] = useState(null);
  const [now, setNow] = useState(Date.now());
  const [factIdx, setFactIdx] = useState(0);

  useEffect(() => {
    getStats().then(setStats).catch(() => {});
    listEvents({ onlyUpcoming: true }).then((e) => setNextEvent(e[0] || null)).catch(() => {});
    const t = setInterval(() => setNow(Date.now()), 60000);
    const f = setInterval(() => setFactIdx((i) => i + 1), 9000);
    return () => {
      clearInterval(t);
      clearInterval(f);
    };
  }, []);

  let cd = null;
  if (nextEvent) {
    const diff = new Date(nextEvent.date_activity) - now;
    if (diff > 0) {
      cd = {
        d: Math.floor(diff / 86400000),
        h: Math.floor((diff % 86400000) / 3600000),
        m: Math.floor((diff % 3600000) / 60000),
      };
    }
  }

  const fact = facts.length ? facts[factIdx % facts.length] : null;

  return (
    <section className="py-10">
      <div className="mx-auto max-w-6xl px-4">
        {/* Estadísticas */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { icon: "ri-calendar-event-line", value: stats?.events ?? 0, label: "Eventos", to: "/eventos" },
            { icon: "ri-image-2-line", value: stats?.photos ?? 0, label: "Fotos", to: "/#galeria" },
            { icon: "ri-group-line", value: stats?.users ?? 0, label: "Miembros", to: "/chat" },
          ].map((s) => (
            <Link
              key={s.label}
              to={s.to}
              aria-label={`Ver ${s.label.toLowerCase()}`}
              className="card block px-3 py-4 text-center transition-shadow hover:shadow-md"
              title={`Ir a ${s.label.toLowerCase()}`}
            >
              <i className={`${s.icon} text-2xl text-primary`} />
              <div className="mt-1 text-2xl font-bold text-gray-900 dark:text-gray-100">{s.value}</div>
              <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">{s.label}</div>
            </Link>
          ))}
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {/* Cuenta atrás */}
          {nextEvent && (
            <Link
              to={`/eventos/${nextEvent.id}`}
              className="card block p-5 transition-shadow hover:shadow-md"
              title="Ver el evento"
            >
              <p className="text-sm font-semibold uppercase tracking-wide text-primary">Próximo evento</p>
              <h3 className="mt-1 text-lg">{nextEvent.name}</h3>
              <p className="text-sm text-gray-500">{formatDate(nextEvent.date_activity)}</p>
              {cd ? (
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <Unit value={cd.d} label="Días" />
                  <Unit value={cd.h} label="Horas" />
                  <Unit value={cd.m} label="Min" />
                </div>
              ) : (
                <p className="mt-3 text-sm text-gray-400">¡Ya casi es hoy!</p>
              )}
            </Link>
          )}

          {/* ¿Sabías que...? */}
          {fact && (
            <div className="card flex flex-col justify-center bg-primary/5 p-5">
              <p className="text-sm font-semibold uppercase tracking-wide text-primary">
                <i className="ri-lightbulb-flash-line mr-1" /> ¿Sabías que…?
              </p>
              <p className="mt-2 text-base text-gray-700 dark:text-gray-200">{fact}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
