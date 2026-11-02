import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listEvents } from "@/lib/api";
import { getNeighbors, getStats, getHomeTips } from "@/lib/siteApi";
import { getPoster } from "@/lib/media";
import { formatDate } from "@/lib/format";
import { spainParts } from "@/lib/dates";
import { flagOf } from "../flags";
import CommunityChat from "@/components/site/CommunityChat";
import LotteryBox from "./LotteryBox";

function Unit({ value, label }) {
  return (
    <div className="rounded-lg bg-white/60 px-2 py-1 text-center shadow-sm dark:bg-gray-700/40">
      <div className="text-xl font-bold text-primary">{String(value).padStart(2, "0")}</div>
      <div className="text-[10px] uppercase tracking-wide text-gray-500 dark:text-gray-500">{label}</div>
    </div>
  );
}

function StatCard({ icon, value, label, to }) {
  return (
    <Link
      to={to}
      aria-label={`Ver ${label.toLowerCase()}`}
      className="card flex h-full flex-col items-center justify-center p-4 text-center transition-shadow hover:shadow-md lg:h-auto lg:aspect-square"
      title={`Ir a ${label.toLowerCase()}`}
    >
      <i className={`${icon} text-2xl text-primary`} />
      <div className="mt-1 text-2xl font-bold text-gray-900 dark:text-gray-100">{value}</div>
      <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-500">{label}</div>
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
    <div className="card flex h-full flex-col p-4 lg:h-auto lg:aspect-square">
      <p className="text-xs font-semibold uppercase tracking-wide text-primary">
        <i className="ri-earth-line mr-1" /> Vecinos por el mundo
      </p>
      {n ? (
        <>
          <p className="mt-2 text-sm font-semibold">
            <span aria-hidden>{flagOf(n.country)}</span> {n.name}
            {n.city ? <span className="font-normal text-gray-500 dark:text-gray-500"> · {n.city}</span> : null}
          </p>
          <p className="mt-1 flex-1 text-sm italic text-gray-600 dark:text-gray-300">
            <i className="ri-double-quotes-l text-primary/60" /> {n.message || "Un saludo desde aquí."}
          </p>
        </>
      ) : (
        <p className="mt-2 flex-1 text-sm text-gray-500">Todavía no hay mensajes.</p>
      )}
      <Link to="/vecinos" className="btn btn-outline mt-3 self-start" title="Añadir tu saludo">
        <i className="ri-add-line" /> Añadir saludo
      </Link>
    </div>
  );
}

function PosterOrTips() {
  const [poster, setPoster] = useState(null);
  const [tips, setTips] = useState([]);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    getPoster().then(setPoster).catch(() => {});
    getHomeTips().then(setTips).catch(() => {});
  }, []);

  useEffect(() => {
    if (poster || tips.length <= 1) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % tips.length), 6000);
    return () => clearInterval(t);
  }, [poster, tips.length]);

  if (poster) {
    return (
      <Link to="/calendario" className="card flex h-full flex-col overflow-hidden p-0 transition-shadow hover:shadow-md lg:h-auto lg:aspect-square" title="Ver el calendario">
        <p className="px-4 pt-3 text-xs font-semibold uppercase tracking-wide text-primary">
          <i className="ri-megaphone-line mr-1" /> {poster.title || "Fiestas"}
        </p>
        <img src={poster.image} alt={poster.title || "Cartel de fiestas"} className="mt-2 w-full flex-1 object-cover" />
      </Link>
    );
  }

  const t = tips[idx % Math.max(tips.length, 1)];
  return (
    <div className="card flex h-full flex-col justify-center p-4 lg:h-auto lg:aspect-square">
      <p className="text-xs font-semibold uppercase tracking-wide text-primary">
        <i className="ri-lightbulb-line mr-1" /> ¿Qué puedo hacer?
      </p>
      {t ? (
        <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">
          <i className={`${t.icon || "ri-lightbulb-line"} mr-1 text-primary`} /> {t.text}
        </p>
      ) : (
        <p className="mt-2 text-sm text-gray-500">Pronto habrá novedades.</p>
      )}
      <Link to="/ayuda" className="mt-3 self-start text-xs text-primary underline">Ver más en Ayuda</Link>
    </div>
  );
}

function EventsBox({ count, nextEvent, cd }) {
  return (
    <div className="card flex h-full flex-col p-4 lg:h-auto lg:aspect-square">
      <Link to="/eventos" title="Ir a eventos" className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">
          <i className="ri-calendar-event-line mr-1" /> Eventos
        </p>
        <span className="text-2xl font-bold text-primary">{count ?? 0}</span>
      </Link>
      {nextEvent ? (
        <Link to="/eventos" className="mt-2 flex-1 transition-colors hover:text-primary" title="Ver todos los eventos">
          <p className="flex items-center justify-between text-xs uppercase tracking-wide text-gray-500">
            Próximo evento <i className="ri-arrow-right-line text-primary" />
          </p>
          <h3 className="mt-0.5 text-base">{nextEvent.name}</h3>
          <p className="text-sm text-gray-500 dark:text-gray-500">{formatDate(nextEvent.date_activity)}</p>
          {cd ? (
            <div className="mt-3 grid grid-cols-3 gap-2">
              <Unit value={cd.d} label="Días" />
              <Unit value={cd.h} label="Horas" />
              <Unit value={cd.m} label="Min" />
            </div>
          ) : (
            <p className="mt-3 text-sm text-gray-500 dark:text-gray-500">¡Ya casi es hoy!</p>
          )}
        </Link>
      ) : (
        <p className="mt-2 flex-1 text-sm text-gray-500">No hay eventos próximos.</p>
      )}
    </div>
  );
}

function MiniCalendar({ events }) {
  const spNow = spainParts(new Date());
  const year = spNow.year;
  const month = spNow.month - 1;
  const first = new Date(year, month, 1);
  const startDay = (first.getDay() + 6) % 7; // lunes = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = spNow.day;
  const eventDays = new Set(
    (events || [])
      .map((e) => spainParts(e.date_activity))
      .filter((p) => p && p.year === year && p.month - 1 === month)
      .map((p) => p.day),
  );
  const cells = [];
  for (let i = 0; i < startDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  const monthName = first.toLocaleDateString("es-ES", { month: "long", year: "numeric" });
  const WD = ["L", "M", "X", "J", "V", "S", "D"];

  return (
    <Link to="/calendario" className="card flex h-full flex-col p-4 transition-shadow hover:shadow-md lg:h-auto lg:aspect-square" title="Ver el calendario">
      <p className="text-xs font-semibold uppercase tracking-wide text-primary">
        <i className="ri-calendar-2-line mr-1" /> Calendario
      </p>
      <p className="mt-1 text-sm font-medium capitalize text-gray-700 dark:text-gray-200">{monthName}</p>
      <div className="mt-1 grid grid-cols-7 gap-x-1 text-center text-[11px]">
        {WD.map((d) => (
          <span key={d} className="text-gray-500">{d}</span>
        ))}
        {cells.map((d, i) => (
          <span key={i} className="flex h-5 items-center justify-center">
            {d !== null && (
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full ${
                  eventDays.has(d)
                    ? "bg-primary font-bold text-white"
                    : d === today
                      ? "ring-1 ring-primary text-primary"
                      : "text-gray-600 dark:text-gray-300"
                }`}
              >
                {d}
              </span>
            )}
          </span>
        ))}
      </div>
      <span className="mt-auto self-start pt-1 text-xs text-primary">Ver calendario</span>
    </Link>
  );
}

export default function HomeExtras() {
  const [stats, setStats] = useState(null);
  const [nextEvent, setNextEvent] = useState(null);
  const [upcoming, setUpcoming] = useState([]);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    getStats().then(setStats).catch(() => {});
    listEvents({ onlyUpcoming: true })
      .then((e) => {
        setUpcoming(e || []);
        setNextEvent(e[0] || null);
      })
      .catch(() => {});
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
          <EventsBox count={stats?.events} nextEvent={nextEvent} cd={cd} />
          <LotteryBox fallback={<StatCard icon="ri-image-2-line" value={stats?.photos ?? 0} label="Fotos" to="/#galeria" />} />
          <StatCard icon="ri-group-line" value={stats?.users ?? 0} label="Miembros" to="/chat" />

          <MiniCalendar events={upcoming} />
          <PosterOrTips />
          <NeighborsWall />

          <div className="relative sm:col-span-2 lg:col-span-1 lg:col-start-4 lg:row-start-1 lg:row-span-2">
            <CommunityChat heightClass="h-full max-h-[34rem] min-h-[24rem] lg:absolute lg:inset-0 lg:max-h-none" />
          </div>
        </div>
      </div>
    </section>
  );
}
