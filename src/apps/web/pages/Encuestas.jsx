import { useEffect, useState } from "react";
import { useAuth } from "@/lib/authContext";
import { useAuthGate } from "@/lib/useAuthGate";
import { getPollVotes, getPolls, votePoll } from "@/lib/siteApi";
import PollCarousel from "@/apps/web/components/PollCarousel";
import BackButton from "@/components/layout/BackButton";

export default function Encuestas() {
  const { user, isAdmin } = useAuth();
  const gate = useAuthGate();
  const [polls, setPolls] = useState([]);
  const [votes, setVotes] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const list = await getPolls({ includeInactive: isAdmin });
      setPolls(list);
      const entries = await Promise.all(list.map(async (p) => [p.id, await getPollVotes(p.id)]));
      setVotes(Object.fromEntries(entries));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  const vote = (pollId, idx) =>
    gate(async () => {
      try {
        await votePoll(pollId, user.id, idx);
        await load();
      } catch (err) {
        setError(err.message);
      }
    });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:py-12">
      <BackButton />
      <h1 className="font-pacifico text-4xl">Encuestas</h1>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Opina sobre las cosas del pueblo. Votar requiere iniciar sesión.</p>

      {error && <p className="mt-4 text-sm text-red-500">{error}</p>}

      <div className="mt-6">
        {loading && <p className="text-sm text-gray-400">Cargando…</p>}
        {!loading && polls.length === 0 && <p className="text-sm text-gray-400">Todavía no hay encuestas.</p>}
        {!loading && polls.length > 0 && (
          <PollCarousel polls={polls} votes={votes} userId={user?.id} onVote={(pollId, i) => vote(pollId, i)} />
        )}
      </div>
    </div>
  );
}
