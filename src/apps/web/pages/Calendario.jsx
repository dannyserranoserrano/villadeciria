import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { listEvents } from "@/lib/api";
import { spainDateKey, spainParts } from "@/lib/dates";
import BackButton from "@/components/layout/BackButton";

const MONTHS = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];
const WEEKDAYS = ["L", "M", "X", "J", "V", "S", "D"];

const toKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default function Calendario() {
  const [events, setEvents] = useState([]);
  const [cursor, setCursor] = useState(() => {
    const sp = spainParts(new Date());
    return new Date(sp.year, sp.month - 1, 1);
  });
  const [selected, setSelected] = useState(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    listEvents({}).then(setEvents).catch(() => {});
  }, []);

  const byDay = useMemo(() => {
    const map = {};
    events.forEach((e) => {
      const key = spainDateKey(e.date_activity);
      (map[key] ||= []).push(e);
    });
    return map;
  }, [events]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const startOffset = (new Date(year, month, 1).getDay() + 6) % 7; // lunes = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);

  const monthEvents = useMemo(
    () =>
      events
        .filter((e) => {
          const sp = spainParts(e.date_activity);
          return sp && sp.year === year && sp.month - 1 === month;
        })
        .sort((a, b) => new Date(a.date_activity) - new Date(b.date_activity)),
    [events, year, month],
  );

  const todayKey = spainDateKey(new Date());
  const selectedKey = selected ? toKey(selected) : null;
  const selectedEvents = selectedKey ? byDay[selectedKey] || [] : [];

  const ql = q.trim().toLowerCase();
  const matches = ql
    ? events
        .filter((e) => `${e.name || ""} ${e.activities?.name || ""}`.toLowerCase().includes(ql))
        .sort((a, b) => new Date(a.date_activity) - new Date(b.date_activity))
    : [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 md:py-12">
      <BackButton />
      <h1 className="font-pacifico text-4xl">Calendario</h1>
      <p className="mt-2 text-gray-600 dark:text-gray-500">
        Consulta la agenda del mes y no te pierdas nada de lo que pasa en el pueblo.
      </p>

      <div className="relative mt-4">
        <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
        <input
          className="input pl-9"
          placeholder="Buscar evento por nombre…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {ql ? (
        <div className="card mt-4 p-4">
          <p className="text-sm font-medium text-gray-600 dark:text-gray-300">
            {matches.length} evento{matches.length !== 1 ? "s" : ""} que coinciden con «{q}»
          </p>
          <ul className="mt-3 space-y-2">
            {matches.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-2 last:border-0 dark:border-gray-700">
                <span>
                  {e.icon && <i className={`${e.icon} mr-1 text-primary`} />}
                  <b>{e.name}</b>
                  {e.activities?.name ? <span className="text-sm text-gray-500 dark:text-gray-500"> · {e.activities.name}</span> : null}
                </span>
                <span className="text-sm text-gray-500 dark:text-gray-500">{new Date(e.date_activity).toLocaleString("es-ES", { timeZone: "Europe/Madrid", dateStyle: "long", timeStyle: "short" })}</span>
              </li>
            ))}
            {matches.length === 0 && <li className="text-sm text-gray-500">Sin coincidencias.</li>}
          </ul>
        </div>
      ) : (
        <div className="card mt-6 p-4">
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            className="btn btn-outline"
            aria-label="Mes anterior"
            onClick={() => setCursor(new Date(year, month - 1, 1))}
          >
            ‹
          </button>
          <h2 className="text-xl capitalize">{MONTHS[month]} {year}</h2>
          <button
            type="button"
            className="btn btn-outline"
            aria-label="Mes siguiente"
            onClick={() => setCursor(new Date(year, month + 1, 1))}
          >
            ›
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-gray-500">
          {WEEKDAYS.map((w, i) => (
            <div key={i}>{w}</div>
          ))}
        </div>

        <div className="mt-1 grid grid-cols-7 gap-1">
          {cells.map((d, i) => {
            if (!d) return <div key={i} />;
            const key = toKey(d);
            const hasEvents = (byDay[key] || []).length > 0;
            const isToday = key === todayKey;
            const isSelected = key === selectedKey;
            return (
              <button
                key={i}
                type="button"
                onClick={() => setSelected(d)}
                aria-label={`Día ${d.getDate()}${hasEvents ? " (con eventos)" : ""}`}
                className={`relative flex h-10 flex-col items-center justify-center rounded-lg text-sm transition-colors ${
                  isSelected
                    ? "bg-primary text-white"
                    : isToday
                      ? "bg-primary/10 text-primary-dark-dark"
                      : "hover:bg-gray-100 dark:hover:bg-gray-700"
                }`}
              >
                {d.getDate()}
                {hasEvents && (
                  <span className={`absolute bottom-1 h-1.5 w-1.5 rounded-full ${isSelected ? "bg-white" : "bg-primary"}`} />
                )}
              </button>
            );
          })}
        </div>

        {selected && (
          <div className="mt-4 border-t border-gray-100 pt-3 dark:border-gray-700">
            <p className="text-sm font-medium capitalize">
              {selected.toLocaleDateString("es-ES", { timeZone: "Europe/Madrid", weekday: "long", day: "numeric", month: "long" })}
            </p>
            {selectedEvents.length === 0 ? (
              <p className="mt-1 text-sm text-gray-500">Sin eventos este día.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {selectedEvents.map((e) => (
                  <li key={e.id}>
                    <Link to={`/eventos/${e.id}`} className="flex items-center gap-2 text-sm text-primary hover:opacity-80">
                      {e.icon && <i className={e.icon} />} {e.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
      )}

      <div className="mt-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Agenda</p>
            <h2 className="mt-1 text-2xl font-bold capitalize">Qué pasa en {MONTHS[month]}</h2>
          </div>
          <span className="rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary-dark-dark">
            {monthEvents.length} evento{monthEvents.length !== 1 ? "s" : ""}
          </span>
        </div>

        {monthEvents.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-200 p-6 text-center dark:border-gray-700">
            <i className="ri-calendar-2-line text-3xl text-gray-300" />
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              No hay eventos en {MONTHS[month]}. Cambia de mes o consulta los próximos eventos.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {monthEvents.map((e) => {
              const d = new Date(e.date_activity);
              return (
                <Link
                  key={e.id}
                  to={`/eventos/${e.id}`}
                  className="group flex items-center gap-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md dark:border-gray-700 dark:bg-gray-800"
                >
                  <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-primary/10 text-primary-dark-dark">
                    <span className="text-[10px] font-semibold uppercase leading-none">
                      {d.toLocaleDateString("es-ES", { timeZone: "Europe/Madrid", weekday: "short" }).replace(".", "")}
                    </span>
                    <span className="text-xl font-bold leading-tight">{d.getDate()}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium uppercase tracking-wide text-primary">
                      {e.activities?.icon && <i className={`${e.activities.icon} mr-1`} />}
                      {e.activities?.name ?? "Evento"}
                    </p>
                    <h3 className="truncate text-base font-semibold text-gray-900 group-hover:text-primary dark:text-gray-100">
                      {e.icon && <i className={`${e.icon} mr-1 text-primary`} />}
                      {e.name}
                    </h3>
                    <p className="mt-0.5 flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
                      <i className="ri-time-line" />
                      {d.toLocaleTimeString("es-ES", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit" })}
                      <span className="text-gray-300 dark:text-gray-600">·</span>
                      {d.toLocaleDateString("es-ES", { timeZone: "Europe/Madrid", day: "numeric", month: "long" })}
                    </p>
                  </div>
                  <i className="ri-arrow-right-line shrink-0 text-xl text-gray-300 transition-colors group-hover:text-primary" />
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
