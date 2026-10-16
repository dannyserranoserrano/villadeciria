import { useEffect, useState } from "react";
import { getMyLotteryEntries } from "@/lib/siteApi";
import { useAuth } from "@/lib/authContext";
import BackButton from "@/components/layout/BackButton";

const today = () => new Date().toISOString().slice(0, 10);
const isOpen = (o) => Boolean(o) && o.active !== false && (!o.deadline || String(o.deadline).slice(0, 10) >= today());

export default function MyLotteries() {
  const { user } = useAuth();
  const [entries, setEntries] = useState([]);
  const [tab, setTab] = useState("actuales");
  const [error, setError] = useState("");

  useEffect(() => {
    getMyLotteryEntries(user.id).then(setEntries).catch((e) => setError(e.message));
  }, [user]);

  const actuales = entries.filter((e) => isOpen(e.lottery_offers));
  const list = tab === "actuales" ? actuales : entries;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <BackButton />
      <h1 className="mb-6 text-3xl">Mis loterías</h1>

      <div className="mb-4 flex flex-wrap gap-2">
        {[
          { id: "actuales", label: "Actuales" },
          { id: "historial", label: "Historial" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`btn ${tab === t.id ? "btn-primary" : "btn-outline"}`}
          >
            <i className={t.id === "historial" ? "ri-history-line" : "ri-ticket-2-line"} /> {t.label}
          </button>
        ))}
      </div>

      {error && <p className="text-red-600">{error}</p>}

      {list.length === 0 ? (
        <p className="text-gray-400">
          {tab === "actuales" ? "No tienes solicitudes activas." : "Todavía no has solicitado lotería."}
        </p>
      ) : (
        <div className="space-y-3">
          {list.map((e) => {
            const o = e.lottery_offers;
            const method = e.payment_methods?.name || o?.payment_methods?.name;
            return (
              <div key={e.id} className="card flex items-start justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="font-medium text-gray-800 dark:text-gray-100">
                    {o?.title ?? "Lotería"}
                    {o?.number && (
                      <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 font-mono text-xs font-semibold text-primary">
                        Nº {o.number}
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                    {e.quantity} participación(es) · {Number(e.amount || 0).toFixed(2)} € ·{" "}
                    {e.paid ? (
                      <span className="font-medium text-emerald-600 dark:text-emerald-400">Pagado</span>
                    ) : (
                      <span className="font-medium text-amber-600 dark:text-amber-400">Pendiente</span>
                    )}
                    {method ? ` · ${method}` : ""}
                  </p>
                  <p className="mt-0.5 text-xs text-gray-400">
                    {o?.deadline ? `Fecha límite: ${new Date(o.deadline).toLocaleDateString("es")}` : "Sin fecha límite"}
                    {e.created_at ? ` · Solicitado el ${new Date(e.created_at).toLocaleDateString("es")}` : ""}
                  </p>
                </div>
                {!isOpen(o) && (
                  <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                    Cerrada
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
