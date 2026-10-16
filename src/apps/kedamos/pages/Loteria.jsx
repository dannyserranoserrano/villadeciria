import { useEffect, useState } from "react";
import { useAuth } from "@/lib/authContext";
import LegalNotice from "@/components/site/LegalNotice";
import Modal from "@/components/site/Modal";
import BackButton from "@/components/layout/BackButton";
import {
  addLotteryEntry,
  addLotteryOffer,
  addLotteryRemoval,
  deleteLotteryEntry,
  deleteLotteryOffer,
  getLotteryEntries,
  getLotteryOffers,
  getLotteryTotal,
  getPaymentMethods,
  queueEmail,
  updateLotteryEntry,
} from "@/lib/siteApi";

function OfferCard({ offer, user, isOwner }) {
  const [entries, setEntries] = useState([]);
  const [total, setTotal] = useState(0);
  const [form, setForm] = useState({ name: "", reference: "", quantity: 1, notes: "" });
  const [error, setError] = useState("");
  const [removeTarget, setRemoveTarget] = useState(null);
  const [reason, setReason] = useState("");

  const isOrganizer = Boolean(user && offer.user_id === user.id);
  // La lista de compradores y el estado solo los ve el organizador de esa oferta;
  // el resto solo ve el total de boletos vendidos. El propietario puede borrarla.
  const canSeeList = isOrganizer;
  const canDeleteOffer = isOrganizer || isOwner;

  const load = () =>
    Promise.all([getLotteryEntries(offer.id), getLotteryTotal(offer.id)])
      .then(([list, tot]) => {
        setEntries(list);
        setTotal(tot);
      })
      .catch(() => {});

  useEffect(() => {
    load();
  }, [offer.id]);
  useEffect(() => {
    setForm((f) => ({ ...f, name: f.name || user?.user_metadata?.name || "" }));
  }, [user]);

  const totalAmount = entries.reduce((n, e) => n + Number(e.amount || 0), 0);
  const myEntries = entries.filter((e) => e.user_id === user?.id);
  const closed = offer.deadline ? String(offer.deadline).slice(0, 10) < new Date().toISOString().slice(0, 10) : false;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const qty = Number(form.quantity) || 1;
      await addLotteryEntry({
        offer_id: offer.id,
        user_id: user.id,
        name: form.name,
        reference: form.reference || null,
        quantity: qty,
        amount: Number(offer.price) * qty,
        payment_method_id: offer.payment_method_id || null,
        buyer_email: user.email || null,
        notes: form.notes || null,
      });
      setForm((f) => ({ ...f, reference: "", quantity: 1, notes: "" }));
      // Correo de confirmación (no bloquea el apunte si falla).
      if (user.email) {
        const importe = Number(offer.price) > 0 ? `, ${(Number(offer.price) * qty).toFixed(2)} €` : "";
        queueEmail({
          to_email: user.email,
          subject: `Confirmación: apunte en "${offer.title}"`,
          html: `<h2 style="margin:0 0 8px">Apunte confirmado</h2>
            <p>Te has apuntado a <b>${offer.title}</b>: ${qty} boleto(s)${importe}.</p>
            <p><a href="${window.location.origin}/loteria">Ver la lotería</a></p>`,
        }).catch(() => {});
      }
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const togglePaid = async (en) => {
    try {
      await updateLotteryEntry(en.id, { paid: !en.paid });
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const doRemove = async (en, why) => {
    setError("");
    try {
      if (why) {
        await addLotteryRemoval({
          offer_id: offer.id,
          offer_title: offer.title,
          buyer_user_id: en.user_id,
          buyer_email: en.buyer_email || null,
          buyer_name: en.name,
          quantity: en.quantity,
          amount: en.amount,
          reason: why,
        });
      }
      await deleteLotteryEntry(en.id);
      setRemoveTarget(null);
      setReason("");
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  // El comprador quita su apunte sin motivo; el organizador debe indicar uno.
  const askRemove = (en) => {
    if (en.user_id === user.id) {
      if (window.confirm("¿Quitar tu apunte?")) doRemove(en, null);
    } else {
      setRemoveTarget(en);
      setReason("");
    }
  };

  const removeOffer = async () => {
    if (!window.confirm("¿Eliminar esta oferta y sus apuntes?")) return;
    try {
      await deleteLotteryOffer(offer.id);
      window.location.reload();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="card p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl">{offer.title}</h2>
          <p className="mt-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 font-mono text-sm font-semibold text-primary">
              <i className="ri-hashtag" /> {offer.number || "—"}
            </span>
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Ofrecido por {offer.profiles?.name ?? "Usuario eliminado"} · {Number(offer.price) > 0 ? `${Number(offer.price).toFixed(2)} €/participación` : "Gratis"}
            {Number(offer.price) > 0 && offer.payment_methods?.name ? ` · Pago: ${offer.payment_methods.name}` : ""}
            {Number(offer.price) > 0 && !offer.payment_link && offer.payment_details ? ` · ${offer.payment_details}` : ""}
            {offer.deadline ? ` · hasta ${new Date(offer.deadline).toLocaleDateString("es")}` : ""}
          </p>
          {offer.description && <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{offer.description}</p>}
        </div>
        {canDeleteOffer && (
          <button className="btn btn-danger" onClick={removeOffer}>Borrar oferta</button>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-4 text-sm">
        <span className="font-medium text-gray-700 dark:text-gray-300">Boletos vendidos: {total}</span>
        {canSeeList && Number(offer.price) > 0 && (
          <span className="font-medium text-gray-700 dark:text-gray-300">Importe: {totalAmount.toFixed(2)} €</span>
        )}
      </div>

      {Number(offer.price) > 0 && offer.payment_link && (
        <a href={offer.payment_link} target="_blank" rel="noopener noreferrer" className="btn btn-success mt-3">
          <i className="ri-secure-payment-line" /> Pagar online
        </a>
      )}

      {/* Lista completa: solo organizador, propietario y admins */}
      {canSeeList ? (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-500 dark:bg-gray-700 dark:text-gray-300">
              <tr>
                <th className="p-2">Nombre</th>
                <th className="p-2">Referencia</th>
                <th className="p-2">Cant.</th>
                <th className="p-2">Importe</th>
                <th className="p-2">Pago</th>
                <th className="p-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {entries.map((en) => (
                <tr key={en.id}>
                  <td className="p-2">{en.name}</td>
                  <td className="p-2 text-gray-500 dark:text-gray-400">{en.reference || "—"}</td>
                  <td className="p-2">{en.quantity}</td>
                  <td className="p-2">{Number(en.amount || 0).toFixed(2)} €</td>
                  <td className="p-2">
                    {en.paid ? (
                      <span className="text-emerald-600 dark:text-emerald-400">Pagado</span>
                    ) : (
                      <span className="text-amber-600 dark:text-amber-400">Pendiente</span>
                    )}
                    {en.payment_methods?.name && <span className="ml-1 text-xs text-gray-400">({en.payment_methods.name})</span>}
                  </td>
                  <td className="p-2">
                    <div className="flex gap-2">
                      {isOrganizer && (
                        <button className="btn btn-outline" onClick={() => togglePaid(en)}>
                          {en.paid ? "Marcar pendiente" : "Marcar pagado"}
                        </button>
                      )}
                      {(isOrganizer || en.user_id === user.id) && (
                        <button className="btn btn-danger" onClick={() => askRemove(en)}>Quitar</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {entries.length === 0 && (
                <tr><td className="p-2 text-gray-400" colSpan={6}>Nadie se ha apuntado todavía.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        myEntries.length > 0 && (
          <div className="mt-4">
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Mis apuntes</p>
            <ul className="mt-2 space-y-1 text-sm">
              {myEntries.map((en) => (
                <li key={en.id} className="flex items-center justify-between gap-2">
                  <span>
                    {en.quantity} boleto(s) · {Number(en.amount || 0).toFixed(2)} € ·{" "}
                    {en.paid ? "Pagado" : "Pendiente"}
                  </span>
                  <button className="btn btn-danger" onClick={() => askRemove(en)}>Quitar</button>
                </li>
              ))}
            </ul>
          </div>
        )
      )}

      {/* Apuntarse */}
      {closed ? (
        <p className="mt-4 rounded-button border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-700/60 dark:bg-amber-900/30 dark:text-amber-200">
          <i className="ri-lock-line mr-1" /> El plazo para apuntarse terminó
          {offer.deadline ? ` el ${new Date(offer.deadline).toLocaleDateString("es")}` : ""}. Ya no se admiten más apuntes.
        </p>
      ) : (
        <form onSubmit={submit} className="mt-4 grid gap-2 sm:grid-cols-4">
          <input className="input" placeholder="Nombre" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input className="input" placeholder="Referencia (p. ej. familia Polo)" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
          <input className="input" type="number" min="1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
          <button type="submit" className="btn btn-success">Apuntarme</button>
        </form>
      )}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      <Modal open={!!removeTarget} title="Retirar compra" onClose={() => setRemoveTarget(null)}>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Vas a retirar el apunte de <b>{removeTarget?.name}</b>. Indica el motivo: se avisará por correo al comprador.
        </p>
        <textarea
          className="input mt-3"
          rows={3}
          placeholder="Motivo de la retirada"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <div className="mt-3 flex gap-2">
          <button className="btn btn-danger" disabled={!reason.trim()} onClick={() => doRemove(removeTarget, reason.trim())}>
            Retirar y avisar
          </button>
          <button className="btn btn-outline" onClick={() => setRemoveTarget(null)}>Cancelar</button>
        </div>
      </Modal>
    </div>
  );
}

export default function Loteria() {
  const { user, isOwner } = useAuth();
  const [offers, setOffers] = useState([]);
  const [methods, setMethods] = useState([]);
  const [form, setForm] = useState({ title: "", number: "", description: "", price: "", deadline: "", payment_method_id: "", payment_details: "", payment_link: "" });
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);

  const load = () => getLotteryOffers().then(setOffers).catch((e) => setError(e.message));
  useEffect(() => {
    load();
    getPaymentMethods().then(setMethods).catch(() => {});
  }, []);

  const createOffer = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await addLotteryOffer({
        user_id: user.id,
        title: form.title,
        number: form.number.trim(),
        description: form.description || null,
        price: Number(form.price) || 0,
        deadline: form.deadline || null,
        payment_method_id: form.payment_method_id ? Number(form.payment_method_id) : null,
        payment_details: form.payment_details || null,
        payment_link: form.payment_link || null,
        contact_email: user.email || null,
        active: true,
      });
      setForm({ title: "", number: "", description: "", price: "", deadline: "", payment_method_id: "", payment_details: "", payment_link: "" });
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <BackButton />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl">Lotería</h1>
          <p className="text-gray-600 dark:text-gray-400">Apúntate a las participaciones que ofrecen los vecinos.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Cancelar" : "+ Ofrecer números"}
        </button>
      </div>

      <div className="mb-6">
        <LegalNotice>
          Villa de Ciria <b>no vende lotería ni recoge dinero</b>: es solo un punto de contacto entre particulares. Los pagos se acuerdan directamente entre las personas.
        </LegalNotice>
      </div>

      {showForm && (
        <form onSubmit={createOffer} className="card mb-6 grid gap-3 p-6 sm:grid-cols-2">
          <input className="input sm:col-span-2" placeholder="Título (p. ej. Lotería de Navidad 2026)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <input className="input sm:col-span-2" placeholder="Número que se juega (obligatorio)" value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} required />
          <input className="input sm:col-span-2" placeholder="Descripción" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <input className="input" type="number" step="0.01" min="0" placeholder="Precio por participación (€)" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
          <input className="input" type="date" placeholder="Fecha límite" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
          {Number(form.price) > 0 && (
            <>
              <select className="input sm:col-span-2" value={form.payment_method_id} onChange={(e) => setForm({ ...form, payment_method_id: e.target.value })}>
                <option value="">Método de pago (cómo te pagan)…</option>
                {methods.filter((m) => m.active).map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
              <input className="input sm:col-span-2" placeholder="Tus datos de pago (Bizum, IBAN…) — solo los verá quien se apunte" value={form.payment_details} onChange={(e) => setForm({ ...form, payment_details: e.target.value })} />
              <input className="input sm:col-span-2" type="url" placeholder="Enlace de pago (opcional): Bizum del banco, Revolut…" value={form.payment_link} onChange={(e) => setForm({ ...form, payment_link: e.target.value })} />
            </>
          )}
          <div className="sm:col-span-2">
            <button type="submit" className="btn btn-success">Publicar oferta</button>
          </div>
        </form>
      )}

      {error && <p className="mb-4 text-red-600">{error}</p>}

      <div className="space-y-6">
        {offers.map((o) => (
          <OfferCard key={o.id} offer={o} user={user} isOwner={isOwner} />
        ))}
        {offers.length === 0 && <p className="text-gray-400">No hay ofertas de lotería todavía.</p>}
      </div>
    </div>
  );
}
