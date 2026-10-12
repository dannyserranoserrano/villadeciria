export default function PollCard({ poll, votes = [], userId, onVote, onDelete }) {
  const options = Array.isArray(poll.options) ? poll.options : [];
  const counts = options.map((_, i) => votes.filter((v) => v.option_index === i).length);
  const total = counts.reduce((a, b) => a + b, 0);
  const myVote = votes.find((v) => v.user_id === userId)?.option_index;
  const voted = myVote !== undefined && myVote !== null;
  const closed = poll.ends_at ? String(poll.ends_at).slice(0, 10) < new Date().toISOString().slice(0, 10) : false;
  const showResults = voted || closed;

  return (
    <div className="card p-6">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-xl">{poll.question}</h3>
        {onDelete && (
          <button className="text-gray-400 hover:text-red-500" onClick={() => onDelete(poll.id)} title="Eliminar encuesta">
            <i className="ri-delete-bin-line" />
          </button>
        )}
      </div>

      <div className="mt-4 space-y-2">
        {options.map((opt, i) => {
          const pct = total ? Math.round((counts[i] / total) * 100) : 0;
          const mine = voted && myVote === i;
          return (
            <button
              key={i}
              onClick={() => !closed && onVote && onVote(i)}
              disabled={closed}
              className={`relative block w-full overflow-hidden rounded-button border px-4 py-2 text-left text-sm transition-colors ${
                mine ? "border-primary" : "border-gray-200 dark:border-gray-700"
              } ${!closed && onVote ? "hover:border-primary" : "cursor-default"}`}
            >
              {showResults && <span className="absolute inset-y-0 left-0 bg-primary/15" style={{ width: `${pct}%` }} aria-hidden />}
              <span className="relative flex items-center justify-between">
                <span className="flex items-center gap-1">
                  {mine && <i className="ri-check-line text-primary" />}
                  {opt}
                </span>
                {showResults && <span className="text-gray-500 dark:text-gray-400">{pct}% · {counts[i]}</span>}
              </span>
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-xs text-gray-400 dark:text-gray-500">
        {total} voto{total === 1 ? "" : "s"}
        {closed ? " · encuesta cerrada" : voted ? " · puedes cambiar tu voto" : ""}
      </p>
    </div>
  );
}
