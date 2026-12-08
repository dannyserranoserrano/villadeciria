import { useEffect, useState } from "react";
import { useAuth } from "@/lib/authContext";
import { useAuthGate } from "@/lib/useAuthGate";
import { getPollVotes, getPolls, votePoll, getGalleryLikes, hasGalleryLike, toggleGalleryLike } from "@/lib/siteApi";
import PollCarousel from "@/apps/web/components/PollCarousel";
import Modal from "@/components/site/Modal";
import ImageLightbox from "@/components/site/ImageLightbox";
import SpeechButton from "@/components/site/SpeechButton";
import { useSpeechState } from "@/lib/speech";
import { QUIZ_BANK } from "../quizData";
import { REFRANES, refranDelDia } from "../refranes";

const SEEN_KEY = "villa-quiz-seen";

function shuffle(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}

// Preguntas generadas a partir de las descripciones de los lugares.
function placeQuestions(places) {
  const pool = (places || []).filter(
    (p) =>
      p.description &&
      p.name &&
      !p.description.toLowerCase().includes(p.name.toLowerCase()),
  );
  if (pool.length < 4) return [];
  return pool.map((p) => ({
    level: "facil",
    points: 1,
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
function buildQuiz(places, level = "facil", count = 6) {
  const pointsByLevel = { facil: 1, medio: 2, dificil: 3 };
  const selectedLevel = pointsByLevel[level] ? level : "facil";
  const staticQs = QUIZ_BANK
    .filter((q) => (q.level || "facil") === selectedLevel)
    .map((q) => ({
      ...q,
      level: selectedLevel,
      points: pointsByLevel[selectedLevel],
      options: shuffle(q.options),
    }));
  // Las preguntas de lugares actuales solo entran en el nivel fácil.
  const dynamicQs = selectedLevel === "facil" ? placeQuestions(places) : [];
  const all = [...staticQs, ...dynamicQs];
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
  const [level, setLevel] = useState(() => {
    try { return localStorage.getItem("villa-quiz-level") || "facil"; } catch { return "facil"; }
  });
  const bestKey = `villa-quiz-best-${user?.id ?? "anon"}-${level}`;
  const [questions, setQuestions] = useState(() => buildQuiz(places, level));
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);
  const [best, setBest] = useState(() => {
    try { return Number(localStorage.getItem(bestKey)) || 0; } catch { return 0; }
  });
  const [leaderboard, setLeaderboard] = useState([]);
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  const loadLeaderboard = async () => {
    try {
      const { getQuizLeaderboard } = await import("@/lib/siteApi");
      const rows = await getQuizLeaderboard(level, 5);
      setLeaderboard(rows);
    } catch {}
  };

  useEffect(() => { loadLeaderboard(); }, [level]);

  // Cada nivel tiene su propia mejor marca.
  useEffect(() => {
    try {
      setBest(Number(localStorage.getItem(bestKey)) || 0);
    } catch {
      setBest(0);
    }
  }, [bestKey]);

  if (questions.length === 0) {
    return <p className="text-sm text-gray-500 dark:text-gray-500">Todavía no hay preguntas disponibles.</p>;
  }

  const reset = (newLevel) => {
    const lvl = newLevel || level;
    setLevel(lvl);
    try { localStorage.setItem("villa-quiz-level", lvl); } catch {}
    setQuestions(buildQuiz(places, lvl));
    setIdx(0);
    setScore(0);
    setCorrect(0);
    setSelected(null);
    setDone(false);
    loadLeaderboard();
  };

  const totalPoints = questions.reduce((s, q) => s + (q.points || 1), 0);

  if (done) {
    return (
      <div className="text-center">
        <p className="text-lg">
          Has obtenido <b className="text-primary">{score}</b> puntos de {totalPoints}.
        </p>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-500">
          Has acertado {correct} de {questions.length} preguntas.
        </p>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-500">
          <i className="ri-trophy-line text-amber-500" /> Mejor marca ({level}): {best}/{totalPoints}
        </p>
        {user && <p className="mt-1 text-xs text-gray-400">Tu puntuación se ha guardado en la clasificación.</p>}
        <div className="mt-4 flex justify-center gap-2">
          <button className="btn btn-primary" onClick={() => reset(level)}>Jugar otra vez</button>
          <button className="btn btn-outline" onClick={() => setShowLeaderboard((v) => !v)}>
            <i className="ri-bar-chart-line" /> Clasificación
          </button>
        </div>
        {showLeaderboard && leaderboard.length > 0 && (
          <div className="mt-4 rounded-lg bg-gray-50 p-3 text-left dark:bg-gray-800">
            <p className="mb-2 text-sm font-semibold">Mejores marcas ({level})</p>
            <ol className="space-y-1 text-sm">
              {leaderboard.map((r, i) => (
                <li key={i} className="flex justify-between">
                  <span>{i + 1}. {r.name || "Anónimo"} {r.surname || ""}</span>
                  <span className="font-medium">{r.score} pts</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    );
  }

  const q = questions[idx];
  const pick = (opt) => {
    if (selected) return;
    setSelected(opt);
    if (opt === q.answer) {
      setScore((s) => s + (q.points || 1));
      setCorrect((c) => c + 1);
    } else {
      setScore((s) => s - 1);
    }
  };
  const next = () => {
    if (idx + 1 >= questions.length) {
      setDone(true);
      if (score > best) {
        setBest(score);
        try { localStorage.setItem(bestKey, String(score)); } catch {}
      }
      if (user) {
        import("@/lib/siteApi").then(({ saveQuizScore }) => {
          saveQuizScore(user.id, score, totalPoints, level).then(() => loadLeaderboard()).catch(() => {});
        });
      }
    } else {
      setIdx((i) => i + 1);
      setSelected(null);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <div className="flex gap-1">
          {["facil", "medio", "dificil"].map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => reset(lvl)}
              title={
                lvl === "facil"
                  ? "Lugares y servicios actuales"
                  : lvl === "medio"
                    ? "Información actual de la villa"
                    : "Historia, documentos y fechas"
              }
              className={`btn btn-xs ${level === lvl ? "btn-primary" : "btn-outline"}`}
            >
              {lvl === "facil" ? "Fácil" : lvl === "medio" ? "Medio" : "Difícil"}
            </button>
          ))}
        </div>
        {best > 0 && (
          <span className="text-sm text-gray-500 dark:text-gray-500">
            <i className="ri-trophy-line text-amber-500" /> Mejor: {best}
          </span>
        )}
        <span className="ml-auto text-sm text-gray-500 dark:text-gray-500">{idx + 1}/{questions.length}</span>
      </div>
      <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
        {level === "facil"
          ? "Lugares y servicios actuales"
          : level === "medio"
            ? "Información actual de la villa"
            : "Historia, documentos y fechas"}
      </p>
      <div data-level={q.level}>
        {q.isPlace ? (
          <>
            <p className="mt-1 text-gray-700 dark:text-gray-300">¿A qué lugar corresponde esta descripción?</p>
            <p className="mt-1 italic text-gray-600 dark:text-gray-500">"{q.question}"</p>
          </>
        ) : (
          <p className="mt-1 text-lg font-medium text-gray-800 dark:text-gray-100">{q.question}</p>
        )}
      </div>
      <div className="mt-4 grid gap-2">
        {q.options.map((opt) => {
          const isCorrect = selected && opt === q.answer;
          const isWrong = selected === opt && opt !== q.answer;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => pick(opt)}
              disabled={!!selected}
              className={`rounded-lg border px-4 py-2 text-left transition-colors ${
                isCorrect
                  ? "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200"
                  : isWrong
                    ? "border-red-500 bg-red-50 text-red-800 dark:bg-red-900/30 dark:text-red-200"
                    : "border-gray-200 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>
      {selected && (
        <button className="btn btn-primary mt-4" onClick={next}>
          {idx + 1 >= questions.length ? "Ver resultado" : "Siguiente"}
        </button>
      )}
    </div>
  );
}

export default function HomeFun({ places = [], gallery = [], facts = [], embedded = false }) {
  const { user } = useAuth();
  const gate = useAuthGate();
  const [refran] = useState(() => refranDelDia());
  const [factIdx, setFactIdx] = useState(0);
  const [openQuiz, setOpenQuiz] = useState(false);
  const [openPolls, setOpenPolls] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [polls, setPolls] = useState([]);
  const [pollVotes, setPollVotes] = useState({});

  useEffect(() => {
    getPolls().then(setPolls).catch(() => {});
  }, []);

  useEffect(() => {
    const quizHandler = () => setOpenQuiz(true);
    const pollsHandler = () => gate(() => setOpenPolls(true));
    window.addEventListener("open-quiz", quizHandler);
    window.addEventListener("open-polls", pollsHandler);
    return () => {
      window.removeEventListener("open-quiz", quizHandler);
      window.removeEventListener("open-polls", pollsHandler);
    };
  }, [gate]);

  const handleVote = async (pollId, optionIndex) => {
    if (!user) return;
    try {
      await votePoll(pollId, user.id, optionIndex);
      const v = await getPollVotes(pollId);
      setPollVotes((pv) => ({ ...pv, [pollId]: v }));
    } catch {}
  };

  useEffect(() => {
    if (openPolls && polls.length) {
      polls.forEach((p) => {
        getPollVotes(p.id).then((v) => setPollVotes((pv) => ({ ...pv, [p.id]: v }))).catch(() => {});
      });
    }
  }, [openPolls, polls]);

  // Las curiosidades se leen: dar tiempo y no cambiarlas mientras suena la voz.
  const speech = useSpeechState();
  useEffect(() => {
    if (speech.status !== "idle") return;
    const f = setInterval(() => {
      // Doble comprobación por si la voz arranca justo al terminar el plazo.
      if (window.speechSynthesis && (window.speechSynthesis.speaking || window.speechSynthesis.paused)) return;
      setFactIdx((i) => i + 1);
    }, 30000);
    return () => clearInterval(f);
  }, [speech.status]);

  const fact = facts.length ? facts[factIdx % facts.length] : null;
  // Foto de la semana: derivada del prop (gallery llega por efecto en WebHome),
  // con índice estable según el día para que no cambie en cada render.
  const fotoItems = gallery.filter((g) => g.image && g.category !== "servicios" && g.category !== "ayuda");
  const fotoIdx = fotoItems.length ? refran % fotoItems.length : 0;
  const fotoItem = fotoItems.length ? fotoItems[fotoIdx] : null;
  const foto = fotoItem?.image || null;
  const fotoId = fotoItem?.id || null;
  const [fotoLikes, setFotoLikes] = useState(0);
  const [fotoLiked, setFotoLiked] = useState(false);
  const [fotoLikeBusy, setFotoLikeBusy] = useState(false);

  useEffect(() => {
    if (!fotoId) {
      setFotoLikes(0);
      setFotoLiked(false);
      return;
    }
    getGalleryLikes(fotoId).then(setFotoLikes).catch(() => {});
    if (user) {
      hasGalleryLike(user.id, fotoId).then(setFotoLiked).catch(() => {});
    } else {
      setFotoLiked(false);
    }
  }, [fotoId, user]);

  const handleFotoLike = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user || !fotoId) return;
    setFotoLikeBusy(true);
    try {
      const nowLiked = await toggleGalleryLike(user.id, fotoId);
      setFotoLiked(nowLiked);
      setFotoLikes((c) => Math.max(0, c + (nowLiked ? 1 : -1)));
    } catch {}
    finally {
      setFotoLikeBusy(false);
    }
  };

  return (
    <section className={embedded ? "" : "py-10"}>
      <div className="mx-auto max-w-6xl px-4">
        {!embedded && <h2 className="font-pacifico my-4 text-center text-4xl">Juegos y curiosidades</h2>}
        <div className="grid gap-4 md:grid-cols-3">
          {foto && (
            <div className="card hidden flex-col overflow-hidden md:flex">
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
                {fotoId && (
                  <button
                    type="button"
                    onClick={handleFotoLike}
                    disabled={!user || fotoLikeBusy}
                    className="absolute bottom-2 right-2 z-10 flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-xs text-gray-800 shadow disabled:opacity-60"
                    title={user ? "Me gusta" : "Inicia sesión para dar Me gusta"}
                  >
                    <i className={fotoLiked ? "ri-heart-fill text-red-500" : "ri-heart-line"} />
                    {fotoLikes}
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-4">
            <div className="card flex flex-1 flex-col justify-center bg-[#C6C8CB] p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold uppercase tracking-wide text-primary">
                  <i className="ri-quill-pen-line mr-1" /> Refrán del día
                </p>
                <SpeechButton
                  id={`refran-${refran}`}
                  text={REFRANES[refran]}
                  className="btn btn-xs btn-outline shrink-0"
                  rate={0.9}
                />
              </div>
              <p className="mt-2 text-base italic text-gray-800">{REFRANES[refran]}</p>
            </div>

          </div>

          {fact && (
            <div className="card flex flex-col justify-center bg-[#C6C8CB] p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold uppercase tracking-wide text-primary">
                  <i className="ri-lightbulb-flash-line mr-1" /> ¿Sabías que…?
                </p>
                <SpeechButton
                  id={`fact-${factIdx}`}
                  text={fact}
                  className="btn btn-xs btn-outline shrink-0"
                />
              </div>
              <p className="mt-2 text-base text-gray-800">{fact}</p>
              <div className="mt-3">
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
        <PollCarousel polls={polls} votes={pollVotes} userId={user?.id} onVote={handleVote} />
      </Modal>

      {photoOpen && (
        <ImageLightbox
          src={foto}
          images={fotoItems.map((g) => g.image)}
          imageIds={fotoItems.map((g) => g.id)}
          index={fotoIdx}
          title="Un rincón de Ciria"
          alt="Imagen del día"
          onClose={() => setPhotoOpen(false)}
        />
      )}
    </section>
  );
}