import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listEvents } from "@/lib/api";
import { useSuggestion } from "@/lib/suggestionContext";
import { useAuth } from "@/lib/authContext";
import { enablePush, disablePush, pushSupported } from "@/lib/push";
import { getMyPushSubscription } from "@/lib/siteApi";
import { getStats, getHomeTips, getPolls, getPollVotes, votePoll } from "@/lib/siteApi";
import { getPoster } from "@/lib/media";
import { formatDate } from "@/lib/format";
import { spainParts } from "@/lib/dates";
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
      className="card flex flex-col items-center justify-center overflow-hidden p-4 text-center transition-shadow hover:shadow-md aspect-square"
      title={`Ir a ${label.toLowerCase()}`}
    >
      <i className={`${icon} text-2xl text-primary`} />
      <div className="mt-1 text-2xl font-bold text-gray-900 dark:text-gray-100">{value}</div>
      <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-500">{label}</div>
    </Link>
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
      <Link to="/calendario" className="card flex flex-col overflow-hidden p-0 transition-shadow hover:shadow-md aspect-square" title="Ver el calendario">
        <p className="px-4 pt-3 text-xs font-semibold uppercase tracking-wide text-primary">
          <i className="ri-megaphone-line mr-1" /> {poster.title || "Fiestas"}
        </p>
        <img src={poster.image} alt={poster.title || "Cartel de fiestas"} className="mt-2 w-full flex-1 object-cover" />
      </Link>
    );
  }

  const t = tips[idx % Math.max(tips.length, 1)];
  return (
    <div className="card flex flex-col justify-center overflow-hidden p-4 aspect-square">
      <p className="text-xs font-semibold uppercase tracking-wide text-primary">
        <i className="ri-lightbulb-line mr-1" /> ¿Qué puedo hacer?
      </p>
      {t ? (
        <p className="mt-2 line-clamp-3 text-sm text-gray-700 dark:text-gray-300">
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
    <div className="card flex flex-col overflow-hidden p-4 aspect-square">
      <Link to="/eventos" title="Ir a eventos" className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">
          <i className="ri-calendar-event-line mr-1" /> Eventos
        </p>
        <span className="text-2xl font-bold text-primary">{count ?? 0}</span>
      </Link>
      {nextEvent ? (
        <Link to="/eventos" className="mt-2 flex flex-1 flex-col transition-colors hover:text-primary" title="Ver todos los eventos">
          <p className="flex items-center justify-between text-xs uppercase tracking-wide text-gray-500">
            Próximo evento <i className="ri-arrow-right-line text-primary" />
          </p>
          <h3 className="mt-0.5 line-clamp-1 text-sm font-semibold">{nextEvent.name}</h3>
          <p className="text-xs text-gray-500 dark:text-gray-500">{formatDate(nextEvent.date_activity)}</p>
          {cd ? (
            <div className="mt-2 grid grid-cols-3 gap-1">
              <Unit value={cd.d} label="Días" />
              <Unit value={cd.h} label="Horas" />
              <Unit value={cd.m} label="Min" />
            </div>
          ) : (
            <p className="mt-2 text-xs text-gray-500 dark:text-gray-500">¡Ya casi es hoy!</p>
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
    <Link to="/calendario" className="card flex flex-col p-4 transition-shadow hover:shadow-md aspect-square" title="Ver el calendario">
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

function PushCard() {
  const { user } = useAuth();
  const [on, setOn] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    getMyPushSubscription(user.id).then((s) => setOn(!!s)).catch(() => {});
  }, [user]);

  if (!pushSupported()) return null;

  const toggle = async () => {
    setBusy(true);
    setMsg("");
    try {
      if (on) {
        await disablePush(user.id);
        setOn(false);
        setMsg("Notificaciones desactivadas.");
      } else {
        await enablePush(user.id);
        setOn(true);
        setMsg("Notificaciones activadas.");
      }
    } catch (e) {
      setMsg(e.message || "Error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card flex items-center gap-4 p-4">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        <i className="ri-notification-3-line text-2xl" />
      </span>
      <div className="flex-1">
        <p className="font-semibold">Notificaciones push</p>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {user ? (on ? "Activadas: te avisaremos de nuevos eventos." : "Actívalas para no perderte eventos.") : "Inicia sesión para activarlas."}
        </p>
        {msg && <p className="text-xs text-emerald-600">{msg}</p>}
      </div>
      {user && (
        <button type="button" onClick={toggle} disabled={busy} className={on ? "btn btn-outline btn-sm" : "btn btn-primary btn-sm"}>
          {busy ? "…" : on ? "Desactivar" : "Activar"}
        </button>
      )}
    </div>
  );
}

function EncuestasCard() {
  const { user } = useAuth();
  const [polls, setPolls] = useState([]);
  const [votes, setVotes] = useState({});
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    getPolls().then(setPolls).catch(() => {});
  }, []);

  useEffect(() => {
    if (polls.length) {
      polls.forEach((p) => {
        getPollVotes(p.id).then((v) => setVotes((pv) => ({ ...pv, [p.id]: v }))).catch(() => {});
      });
    }
  }, [polls]);

  if (polls.length === 0) return null;

  const total = polls.length;
  const current = ((idx % total) + total) % total;
  const poll = polls[current];
  const pollVotes = votes[poll.id] || [];
  const hasVoted = user && pollVotes.some((v) => v.user_id === user.id);

  const handleVote = async (i) => {
    if (!user) return;
    try {
      await votePoll(poll.id, user.id, i);
      const v = await getPollVotes(poll.id);
      setVotes((pv) => ({ ...pv, [poll.id]: v }));
    } catch {}
  };

  const go = (dir) => setIdx((i) => i + dir);

  return (
    <div className="card flex flex-col p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-primary">
        <i className="ri-bar-chart-2-line mr-1" /> Encuestas
      </p>
      <div className="mt-2 flex-1">
        <p className="text-sm font-medium">{poll.question}</p>
        <div className="mt-2 space-y-1">
          {poll.options.map((opt, i) => {
            const count = pollVotes.filter((v) => v.option_index === i).length;
            const totalVotes = pollVotes.length || 1;
            const pct = Math.round((count / totalVotes) * 100);
            const isMine = hasVoted && pollVotes.find((v) => v.user_id === user.id)?.option_index === i;
            return (
              <button
                key={i}
                type="button"
                onClick={() => handleVote(i)}
                disabled={!user || hasVoted}
                className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                  isMine ? "border-primary bg-primary/10" : "border-gray-200 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
                }`}
              >
                <span>{opt}</span>
                <span className="text-xs text-gray-500">{count} ({pct}%)</span>
              </button>
            );
          })}
        </div>
        {!user && <p className="mt-2 text-xs text-gray-500">Inicia sesión para votar.</p>}
      </div>
      {total > 1 && (
        <div className="mt-3 flex items-center justify-between">
          <button type="button" onClick={() => go(-1)} className="btn btn-xs btn-outline" disabled={current === 0}>
            ‹ Anterior
          </button>
          <span className="text-xs text-gray-500">{current + 1} / {total}</span>
          <button type="button" onClick={() => go(1)} className="btn btn-xs btn-outline" disabled={current === total - 1}>
            Siguiente ›
          </button>
        </div>
      )}
    </div>
  );
}

export default function HomeExtras() {
  const { openSuggestion } = useSuggestion();
  const { user } = useAuth();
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
          <LotteryBox fallback={
            <Link to="/historia" className="card flex h-full flex-col items-center justify-center p-4 text-center transition-shadow hover:shadow-md aspect-square" title="Ver archivos históricos">
              <i className="ri-archive-2-line text-2xl text-primary" />
              <div className="mt-1 text-2xl font-bold text-gray-900 dark:text-gray-100">→</div>
              <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-500">Archivos históricos</div>
            </Link>
          } />
          <MiniCalendar events={upcoming} />
          <PosterOrTips />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-4">
            <PushCard />
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event("open-ai-assistant"))}
              className="card flex w-full items-center gap-4 p-4 text-left transition-shadow hover:shadow-md"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <i className="ri-chat-3-line text-2xl" />
              </span>
              <div className="flex-1">
                <p className="font-semibold">¿Tienes dudas sobre el pueblo?</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Pregúntale al asistente de Ciria: historia, rutas, gastronomía, monumentos…</p>
              </div>
              <i className="ri-arrow-right-line text-xl text-primary" />
            </button>
            <button
              type="button"
              onClick={openSuggestion}
              className="card flex w-full items-center gap-4 p-4 text-left transition-shadow hover:shadow-md"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <i className="ri-lightbulb-line text-2xl" />
              </span>
              <div className="flex-1">
                <p className="font-semibold">¿Tienes una idea o sugerencia?</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Envíanos tus comentarios, propuestas o dudas. También puedes solicitar encuestas personalizadas o añadir información.</p>
              </div>
              <i className="ri-arrow-right-line text-xl text-primary" />
            </button>
          </div>
          <EncuestasCard />
        </div>
      </div>
    </section>
  );
}
