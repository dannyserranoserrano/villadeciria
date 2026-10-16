import { useEffect, useState } from "react";
import { addLotteryEntry, getLotteryOffers, queueEmail } from "@/lib/siteApi";
import { useAuth } from "@/lib/authContext";
import { useAuthGate } from "@/lib/useAuthGate";
import Modal from "@/components/site/Modal";

// Recuadro de la portada para los números de lotería publicados. Mientras haya
// números vigentes (con plazo abierto) muestra cada número con su botón
// «Solicitar»; si no hay ninguno, muestra el recuadro de fotos (fallback).
const today = () => new Date().toISOString().slice(0, 10);

export default function LotteryBox({ fallback }) {
  const { user } = useAuth();
  const gate = useAuthGate();
  const [offers, setOffers] = useState([]);
  const [target, setTarget] = useState(null);
  const [form, setForm] = useState({ name: "", reference: "", quantity: 1, notes: "" });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    getLotteryOffers()
      .then((list) =>
        setOffers(
          (list || []).filter(
            (o) =>
              o.active !== false &&
              (o.number || "").trim() &&
              (!o.deadline || String(o.deadline).slice(0, 10) >= today()),
          ),
        ),
      )
      .catch(() => {});
  }, []);

  if (!offers.length) return fallback;

  const open = (o) =>
    gate(() => {
      setTarget(o);
      setMsg("");
      setError("");
      setForm({ name: user?.user_metadata?.name || "", reference: "", quantity: 1, notes: "" });
    });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const qty = Number(form.quantity) || 1;
      await addLotteryEntry({
        offer_id: target.id,
        user_id: user.id,
        name: form.name,
        reference: form.reference || null,
        quantity: qty,
        amount: Number(target.price) * qty,
        payment_method_id: target.payment_method_id || null,
        buyer_email: user.email || null,
        notes: form.notes || null,
      });
      if (user.email) {
        const importe = Number(target.price) > 0 ? `, ${(Number(target.price) * qty).toFixed(2)} €` : "";
        queueEmail({
          to_email: user.email,
          subject: `Confirmación: apunte en "${target.title}"`,
          html: `<h2 style="margin:0 0 8px">Apunte confirmado</h2>
            <p>Te has apuntado a <b>${target.title}</b> (número ${target.number || ""}): ${qty} participación(es)${importe}.</p>
            <p><a href="${window.location.origin}/loteria">Ver la lotería</a></p>`,
        }).catch(() => {});
      }
      setMsg(`¡Listo! Te has apuntado a ${qty} participación(es).`);
      setTarget(null);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="card flex h-full flex-col items-center justify-center p-4 text-center lg:h-auto lg:aspect-square">
      <p className="text-xs font-semibold uppercase tracking-wide text-primary">
        <i className="ri-gift-line mr-1" /> Números de lotería
      </p>
      <div className="mt-1 w-full space-y-3">
        {offers.map((o) => (
          <div key={o.id}>
            <div className="font-mono text-xl font-bold text-gray-900 dark:text-gray-100">{o.number}</div>
            {o.title && <div className="text-[11px] text-gray-500 dark:text-gray-400">{o.title}</div>}
            <button type="button" className="btn btn-primary mt-1 px-3 py-1 text-xs" onClick={() => open(o)}>
              Solicitar
            </button>
          </div>
        ))}
      </div>
      {msg && <p className="mt-2 text-xs text-emerald-600 dark:text-emerald-400">{msg}</p>}

      <Modal open={!!target} title={`Solicitar número ${target?.number || ""}`} onClose={() => setTarget(null)}>
        <form onSubmit={submit} className="space-y-3">
          <input className="input" placeholder="Nombre" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input className="input" placeholder="Referencia (p. ej. familia Polo)" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
          <div>
            <label className="label" htmlFor="lq">Participaciones</label>
            <input id="lq" className="input" type="number" min="1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
          </div>
          <input className="input" placeholder="Notas (opcional)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" className="btn btn-success">Enviar solicitud</button>
            <button type="button" className="btn btn-outline" onClick={() => setTarget(null)}>Cancelar</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
