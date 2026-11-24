import { useEffect, useState } from "react";
import { useAuth } from "@/lib/authContext";
import { useAuthGate } from "@/lib/useAuthGate";
import { getPollVotes, getPolls, votePoll } from "@/lib/siteApi";
import PollCarousel from "@/apps/web/components/PollCarousel";
import Modal from "@/components/site/Modal";
import ImageLightbox from "@/components/site/ImageLightbox";
import { QUIZ_BANK } from "../quizData";
import { REFRANES, refranDelDia } from "../refranes";

const SEEN_KEY = "villa-quiz-seen";

function shuffle(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}

// Preguntas generadas a partir de las descripciones de los lugares.
function placeQuestions(places) {
  const pool = (places || []).filter((p) => p.description && p.name);
  if (pool.length < 4) return [];
  return pool.map((p) => ({
    question: p.description,
    answer: p.name,
    isPlace: true,
    options: shuffle([
      p.name,
      ...shuffle(pool.filter((x) => x.id !== p.id))
        .slice(0, 3)
        .map((x) => x.name),
    ]),
  }));
}

function readSeen() {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) || "[]");
  } catch {
    return [];
  }
}

// Construye una tanda de preguntas combinando el banco fijo y los lugares,
// evitando repetir las ya vistas (memoria en localStorage).
function buildQuiz(places, count = 6) {
  const staticQs = QUIZ_BANK.map((q) => ({ ...q, options: shuffle(q.options) }));
  const all = [...staticQs, ...placeQuestions(places)];
  if (all.length === 0) return [];

  const seen = new Set(readSeen());
  const unseen = all.filter((q) => !seen.has(q.question));
  const source = unseen.length >= count ? unseen : all;
  const picked = shuffle(source).slice(0, Math.min(count, source.length));

  try {
    const keep = Math.max(count, Math.floor(all.length * 0.5));
    const merged = [...readSeen(), ...picked.map((q) => q.question)].slice(-keep);
    localStorage.setItem(SEEN_KEY, JSON.stringify(merged));
  } catch {
    // localStorage no disponible: se sigue sin memoria de vistas.
  }
  return picked;
}

function Quiz({ places }) {
  const { user } = useAuth();
  const bestKey = `villa-quiz-best-${user?.id ?? "anon"}`;
  const [questions, setQuestions] = useState(() => buildQuiz(places));
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [best, setBest] = useState(() => {
    try {
      return Number(localStorage.getItem(bestKey)) || 0;
    } catch {
      return 0;
    }
  });

  if (questions.length === 0) {
    return <p className="text-sm text-gray-500 dark:text-gray-500">Todavía no hay preguntas disponibles.</p>;
  }

  const reset = () => {
    setQuestions(buildQuiz(places));
    setIdx(0);
    setScore(0);
    setSelected(null);
    setDone(false);
  };

  if (done) {
    return (
      <div className="text-center">
        <p className="text-lg">
          Has acertado <b className="text-primary">{score}</b> de {questions.length}.
        </p>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-500">
          <i className="ri-trophy-line text-amber-500" /> Mejor marca: {best}/{questions.length}
        </p>
        <button className="btn btn-primary mt-4" onClick={reset}>Jugar otra vez</button>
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
    if (idx + 1 >= questions.length) {
      setDone(true);
      if (score > best) {
        setBest(score);
        try {
          localStorage.setItem(bestKey, String(score));
        } catch {
          // localStorage no disponible: no se guarda la marca.
        }
      }
    } else {
      setIdx((i) => i + 1);
      setSelected(null);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        {best > 0 && (
          <span className="text-sm text-gray-500 dark:text-gray-500">
            <i className="ri-trophy-line text-amber-500" /> Mejor: {best}
          </span>
        )}
        <span className="ml-auto text-sm text-gray-500 dark:text-gray-500">{idx + 1}/{questions.length}</span>
      </div>
      {q.isPlace ? (
        <>
          <p className="mt-1 text-gray-700 dark:text-gray-300">¿A qué lugar de Ciria corresponde esta descripción?</p>
          <p className="mt-1 italic text-gray-600 dark:text-gray-500">"{q.question}"</p>
        </>
      ) : (
        <p className="mt-1 text-lg font-medium text-gray-800 dark:text-gray-100">{q.question}</p>
      )}
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {q.options.map((opt) => {
          const state = !selected ? "" : opt === q.answer ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-900/40" : opt === selected ? "border-red-400 bg-red-50 dark:bg-red-900/40" : "";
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
  const [loaded, setLoaded] = useState(false);

  const load = async () => {
    const list = await getPolls();
    setPolls(list);
    const entries = await Promise.all(list.map(async (p) => [p.id, await getPollVotes(p.id)]));
    setVotes(Object.fromEntries(entries));
  };

  useEffect(() => {
    load()
      .catch(() => {})
      .finally(() => setLoaded(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!loaded) return <p className="text-sm text-gray-500 dark:text-gray-500">Cargando…</p>;
  if (polls.length === 0) return <p className="text-sm text-gray-500 dark:text-gray-500">Todavía no hay encuestas.</p>;

  const vote = (pollId, i) =>
    gate(async () => {
      await votePoll(pollId, user.id, i);
      await load();
    });

  return <PollCarousel polls={polls} votes={votes} userId={user?.id} onVote={vote} />;
}

export default function HomeFun({ places = [], gallery = [], facts = [] }) {
  const gate = useAuthGate();
  const [refran] = useState(() => refranDelDia());
  const [factIdx, setFactIdx] = useState(0);
  const [openQuiz, setOpenQuiz] = useState(false);
  const [openPolls, setOpenPolls] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);

  useEffect(() => {
    const f = setInterval(() => setFactIdx((i) => i + 1), 9000);
    return () => clearInterval(f);
  }, []);

  const fact = facts.length ? facts[factIdx % facts.length] : null;
  // Foto de la semana: derivada del prop (gallery llega por efecto en WebHome),
  // con índice estable según el día para que no cambie en cada render.
  const fotoItems = gallery.filter((g) => g.image && g.category !== "servicios" && g.category !== "ayuda");
  const fotoIdx = fotoItems.length ? refran % fotoItems.length : 0;
  const foto = fotoItems.length ? fotoItems[fotoIdx].image : null;

  return (
    <section className="py-10">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="font-pacifico mb-5 text-center text-4xl">Juegos y curiosidades</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {foto && (
            <div className="card flex flex-col overflow-hidden">
              <div className="relative flex-1">
                <button
                  type="button"
                  onClick={() => setPhotoOpen(true)}
                  className="block h-full w-full cursor-zoom-in"
                  title="Ampliar la imagen"
                  aria-label="Ampliar la imagen del día"
                >
                  <img src={foto} alt="Imagen del día" className="h-44 w-full object-cover md:h-full" />
                </button>
                <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white backdrop-blur">
                  <i className="ri-camera-lens-line mr-1" /> Imagen del Día
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-4">
            <div className="card flex flex-1 flex-col justify-center bg-primary/5 p-5">
              <p className="text-sm font-semibold uppercase tracking-wide text-primary">
                <i className="ri-quill-pen-line mr-1" /> Refrán del día
              </p>
              <p className="mt-2 text-base italic text-gray-700 dark:text-gray-200">{REFRANES[refran]}</p>
              <button
                type="button"
                onClick={() => {
                  try {
                    window.speechSynthesis.cancel();
                    const u = new SpeechSynthesisUtterance(REFRANES[refran]);
                    u.lang = "es-ES";
                    u.rate = 0.9;
                    window.speechSynthesis.speak(u);
                  } catch {}
                }}
                className="btn btn-xs btn-outline mt-2 self-start"
              >
                <i className="ri-volume-up-line" /> Escuchar
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button className="btn btn-primary" onClick={() => gate(() => setOpenQuiz(true))}>
                <i className="ri-question-line" /> Jugar al quiz
              </button>
              <button className="btn btn-outline" onClick={() => gate(() => setOpenPolls(true))}>
                <i className="ri-bar-chart-2-line" /> Ver encuestas
              </button>
            </div>
          </div>

          {fact && (
            <div className="card flex flex-col justify-center bg-primary/5 p-5">
              <p className="text-sm font-semibold uppercase tracking-wide text-primary">
                <i className="ri-lightbulb-flash-line mr-1" /> ¿Sabías que…?
              </p>
              <p className="mt-2 text-base text-gray-700 dark:text-gray-200">{fact}</p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    try {
                      window.speechSynthesis.cancel();
                      const u = new SpeechSynthesisUtterance(fact);
                      u.lang = "es-ES";
                      u.rate = 0.95;
                      window.speechSynthesis.speak(u);
                    } catch {}
                  }}
                  className="btn btn-xs btn-outline"
                >
                  <i className="ri-volume-up-line" /> Escuchar
                </button>
                <button
                  type="button"
                  onClick={() => setFactIdx((i) => i + 1)}
                  className="btn btn-xs btn-outline"
                >
                  <i className="ri-arrow-right-line" /> Siguiente
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <Modal open={openQuiz} title="¿Cuánto sabes de Ciria?" onClose={() => setOpenQuiz(false)}>
        <Quiz places={places} />
      </Modal>
      <Modal open={openPolls} title="Encuestas del pueblo" onClose={() => setOpenPolls(false)}>
        <PollWidget />
      </Modal>

      {photoOpen && (
        <ImageLightbox
          src={foto}
          images={fotoItems.map((g) => g.image)}
          index={fotoIdx}
          title="Un rincón de Ciria"
          alt="Imagen del día"
          onClose={() => setPhotoOpen(false)}
        />
      )}
    </section>
  );
}
