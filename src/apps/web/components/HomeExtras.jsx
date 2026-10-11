import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listEvents } from "@/lib/api";
import { getNeighbors, getStats } from "@/lib/siteApi";
import { formatDate } from "@/lib/format";
import { flagOf } from "../flags";
import CommunityChat from "@/components/site/CommunityChat";

function Unit({ value, label }) {
  return (
    <div className="rounded-lg bg-white/60 px-2 py-1 text-center shadow-sm dark:bg-gray-700/40">
      <div className="text-xl font-bold text-primary">{String(value).padStart(2, "0")}</div>
      <div className="text-[10px] uppercase tracking-wide text-gray-500 dark:text-gray-400">{label}</div>
    </div>
  );
}

function StatCard({ icon, value, label, to }) {
  return (
    <Link
      to={to}
      aria-label={`Ver ${label.toLowerCase()}`}
      className="card flex flex-col items-center justify-center p-4 text-center transition-shadow hover:shadow-md"
      title={`Ir a ${label.toLowerCase()}`}
    >
      <i className={`${icon} text-2xl text-primary`} />
      <div className="mt-1 text-2xl font-bold text-gray-900 dark:text-gray-100">{value}</div>
      <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">{label}</div>
    </Link>
  );
}

function NeighborsWall() {
  const [neighbors, setNeighbors] = useState([]);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    getNeighbors().then(setNeighbors).catch(() => {});
  }, []);

  useEffect(() => {
    if (neighbors.length <= 1) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % neighbors.length), 5000);
    return () => clearInterval(t);
  }, [neighbors.length]);

  const n = neighbors[idx % Math.max(neighbors.length, 1)];

  return (
    <Link to="/vecinos" className="card flex h-full flex-col justify-center p-4 transition-shadow hover:shadow-md" title="Ver el muro de vecinos">
      <p className="text-xs font-semibold uppercase tracking-wide text-primary">
        <i className="ri-earth-line mr-1" /> Vecinos por el mundo
      </p>
      {n ? (
        <>
          <p className="mt-2 text-sm font-semibold">
            <span aria-hidden>{flagOf(n.country)}</span> {n.name}
            {n.city ? <span className="font-normal text-gray-500 dark:text-gray-400"> · {n.city}</span> : null}
          </p>
          <p className="mt-1 text-sm italic text-gray-600 dark:text-gray-300">
            <i className="ri-double-quotes-l text-primary/60" /> {n.message || "Un saludo desde aquí."}
          </p>
        </>
      ) : (
        <p className="mt-2 text-sm text-gray-400">Todavía no hay mensajes.</p>
      )}
    </Link>
  );
}

export default function HomeExtras() {
  const [stats, setStats] = useState(null);
  const [nextEvent, setNextEvent] = useState(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    getStats().then(setStats).catch(() => {});
    listEvents({ onlyUpcoming: true }).then((e) => setNextEvent(e[0] || null)).catch(() => {});
    const t = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(t);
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

  return (
    <section className="py-10">
      <div className="mx-auto max-w-6xl px-4">
        {/* Tarjetas en 4 columnas; el chat ocupa la última columna y toda la altura */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon="ri-calendar-event-line" value={stats?.events ?? 0} label="Eventos" to="/eventos" />
          <StatCard icon="ri-image-2-line" value={stats?.photos ?? 0} label="Fotos" to="/#galeria" />
          <StatCard icon="ri-group-line" value={stats?.users ?? 0} label="Miembros" to="/chat" />

          {nextEvent ? (
            <Link
              to={`/eventos/${nextEvent.id}`}
              className="card flex h-full flex-col p-4 transition-shadow hover:shadow-md"
              title="Ver el evento"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">Próximo evento</p>
              <h3 className="mt-1 text-base">{nextEvent.name}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">{formatDate(nextEvent.date_activity)}</p>
              {cd ? (
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <Unit value={cd.d} label="Días" />
                  <Unit value={cd.h} label="Horas" />
                  <Unit value={cd.m} label="Min" />
                </div>
              ) : (
                <p className="mt-3 text-sm text-gray-400 dark:text-gray-500">¡Ya casi es hoy!</p>
              )}
            </Link>
          ) : (
            <div className="card flex h-full flex-col p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">Próximo evento</p>
              <p className="mt-2 flex-1 text-sm text-gray-400">No hay eventos próximos.</p>
            </div>
          )}

          <Link to="/calendario" className="card flex h-full flex-col p-4 transition-shadow hover:shadow-md" title="Ver calendario">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              <i className="ri-calendar-2-line mr-1" /> Calendario
            </p>
            <p className="mt-2 flex-1 text-sm text-gray-600 dark:text-gray-300">
              Consulta los próximos eventos y las fiestas del pueblo.
            </p>
            <span className="btn btn-outline mt-3 self-start">Ver calendario</span>
          </Link>

          <NeighborsWall />

          <div className="sm:col-span-2 lg:col-span-1 lg:col-start-4 lg:row-start-1 lg:row-span-2">
            <CommunityChat heightClass="h-full min-h-[24rem]" />
          </div>
        </div>
      </div>
    </section>
  );
}
