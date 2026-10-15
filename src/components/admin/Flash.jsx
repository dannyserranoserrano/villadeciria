// Avisos de éxito/error de las páginas de administración.
export default function Flash({ msg, error, className = "mb-3" }) {
  if (!msg && !error) return null;
  return (
    <div className={`space-y-1 ${className}`}>
      {msg && <p className="text-sm text-emerald-600 dark:text-emerald-400">{msg}</p>}
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}
