import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/authContext";
import { useAuthGate } from "@/lib/useAuthGate";
import { getPollVotes, getPolls, votePoll } from "@/lib/siteApi";
import PollCarousel from "@/apps/web/components/PollCarousel";

const REFRANES = [
  "En abril, aguas mil.",
  "A quien madruga, Dios le ayuda.",
  "Más vale tarde que nunca.",
  "No por mucho madrugar amanece más temprano.",
  "Quien tiene un amigo tiene un tesoro.",
  "El que siembra vientos recoge tempestades.",
  "En boca cerrada no entran moscas.",
];

function buildQuiz(places) {
  const pool = places.filter((p) => p.description && p.name);
  if (pool.length < 4) return [];
  const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 5);
  return shuffled.map((p) => {
    const others = pool
      .filter((x) => x.id !== p.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((x) => x.name);
    return {
      question: p.description,
      answer: p.name,
      options: [p.name, ...others].sort(() => Math.random() - 0.5),
    };
  });
}

function Quiz({ places }) {
  const questions = useMemo(() => buildQuiz(places), [places]);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  if (questions.length === 0) return null;
  if (done) {
    return (
      <div className="card p-6 text-center">
        <h3 className="text-xl">¿Cuánto sabes de Ciria?</h3>
        <p className="mt-3 text-lg">
          Has acertado <b className="text-primary">{score}</b> de {questions.length}.
        </p>
        <button className="btn btn-primary mt-4" onClick={() => { setIdx(0); setScore(0); setSelected(null); setDone(false); }}>
          Jugar otra vez
        </button>
      </div>
    );
  }

  const q = questions[idx];
  const pick = (opt) => {
    if (selected) return;
    setSelected(opt);
    if (opt === q.answer) setScore((s) => s + 1);
  };
  const next = () => {
    if (idx + 1 >= questions.length) setDone(true);
    else {
      setIdx((i) => i + 1);
      setSelected(null);
    }
  };

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between">
        <h3 className="text-xl">¿Cuánto sabes de Ciria?</h3>
        <span className="text-sm text-gray-500">{idx + 1}/{questions.length}</span>
      </div>
      <p className="mt-3 text-gray-700">¿A qué lugar de Ciria corresponde esta descripción?</p>
      <p className="mt-1 italic text-gray-600">"{q.question}"</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {q.options.map((opt) => {
          const state = !selected ? "" : opt === q.answer ? "border-emerald-500 bg-emerald-50" : opt === selected ? "border-red-400 bg-red-50" : "";
          return (
            <button key={opt} onClick={() => pick(opt)} className={`rounded-button border px-4 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-700 ${state}`}>
              {opt}
            </button>
          );
        })}
      </div>
      {selected && (
        <div className="mt-4 text-right">
          <button className="btn btn-primary" onClick={next}>{idx + 1 >= questions.length ? "Ver resultado" : "Siguiente →"}</button>
        </div>
      )}
    </div>
  );
}

function PollWidget() {
  const { user } = useAuth();
  const gate = useAuthGate();
  const [polls, setPolls] = useState([]);
  const [votes, setVotes] = useState({});

  const load = async () => {
    const list = await getPolls();
    setPolls(list);
    const entries = await Promise.all(list.map(async (p) => [p.id, await getPollVotes(p.id)]));
    setVotes(Object.fromEntries(entries));
  };

  useEffect(() => {
    load().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (polls.length === 0) return null;
  const vote = (pollId, i) =>
    gate(async () => {
      await votePoll(pollId, user.id, i);
      await load();
    });

  return <PollCarousel polls={polls} votes={votes} userId={user?.id} onVote={vote} />;
}

export default function HomeFun({ places = [], gallery = [] }) {
  const [refran, setRefran] = useState(0);
  const [foto] = useState(() => (gallery.length ? gallery[Math.floor(Math.random() * gallery.length)].image : null));

  useEffect(() => {
    const t = setInterval(() => setRefran((r) => (r + 1) % REFRANES.length), 6000);
    return () => clearInterval(t);
  }, []);

  return (
    <section className="py-10">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="mb-5 text-center text-3xl">Juegos y curiosidades</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {foto && (
            <div className="card overflow-hidden">
              <img src={foto} alt="Foto de la semana" className="h-44 w-full object-cover" />
              <div className="p-3">
                <p className="text-sm font-semibold uppercase tracking-wide text-primary">
                  <i className="ri-camera-lens-line mr-1" /> Foto de la semana
                </p>
                <p className="text-sm text-gray-500">Un rincón de Ciria.</p>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-4">
            <div className="card flex flex-1 flex-col justify-center bg-primary/5 p-5">
              <p className="text-sm font-semibold uppercase tracking-wide text-primary">
                <i className="ri-quill-pen-line mr-1" /> Refrán del día
              </p>
              <p className="mt-2 text-base italic text-gray-700">{REFRANES[refran]}</p>
            </div>
          </div>

          <div className="md:col-span-2">
            <PollWidget />
          </div>

          <div className="md:col-span-2">
            <Quiz places={places} />
          </div>
        </div>
      </div>
    </section>
  );
}
