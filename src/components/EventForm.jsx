import { useEffect, useMemo, useState } from "react";
import { toSpainDateTimeLocal, fromSpainDateTimeLocal } from "@/lib/dates";
import { listActivities } from "@/lib/api";
import { getPaymentMethods } from "@/lib/siteApi";
import { EVENT_ICONS } from "@/apps/web/config";
import IconPicker from "@/components/admin/IconPicker";

const empty = {
  activity_id: "",
  name: "",
  description: "",
  price: "",
  date_activity: "",
  icon: "",
  payment_method_id: "",
  payment_details: "",
  payment_link: "",
  signup_deadline: "",
  signup_enabled: true,
  capacity: "",
};

export default function EventForm({ initial, onSubmit, submitLabel = "Guardar" }) {
  const [form, setForm] = useState({ ...empty, ...initial });
  const [activities, setActivities] = useState([]);
  const [methods, setMethods] = useState([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    listActivities()
      .then(setActivities)
      .catch((e) => setError(e.message));
    getPaymentMethods()
      .then(setMethods)
      .catch(() => {});
  }, []);

  const selected = useMemo(
    () => activities.find((a) => String(a.id) === String(form.activity_id)),
    [activities, form.activity_id],
  );
  const isFree = selected?.pay === "Gratis";
  const hasPrice = form.price !== "" && form.price !== null && Number(form.price) > 0;
  const isFreeChecked = isFree || form.price === 0 || form.price === "0";

  const onChange = (e) => {
    const { name, value } = e.target;
    if (name === "activity_id") {
      const act = activities.find((a) => String(a.id) === String(value));
      setForm((f) => ({ ...f, activity_id: value, price: act?.pay === "Gratis" ? "0" : "" }));
      return;
    }
    setForm((f) => ({ ...f, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const payload = {
        ...form,
        date_activity: fromSpainDateTimeLocal(form.date_activity),
        signup_deadline: form.signup_deadline || null,
      };
      await onSubmit(payload);
    } catch (err) {
      setError(err.message || "No se pudo guardar el evento");
    } finally {
      setSaving(false);
    }
  };

  // datetime-local necesita el formato YYYY-MM-DDTHH:mm en horario de España
  const dateValue = form.date_activity ? toSpainDateTimeLocal(form.date_activity) : "";

  return (
    <form onSubmit={handleSubmit} className="card space-y-4 p-6">
      <div>
        <label className="label" htmlFor="name">Nombre del evento</label>
        <input id="name" name="name" required className="input" value={form.name} onChange={onChange} />
      </div>
      <div>
        <label className="label" htmlFor="description">Descripción</label>
        <textarea id="description" name="description" required rows={3} className="input" value={form.description} onChange={onChange} />
      </div>
      <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
        <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-200">
          <input
            type="checkbox"
            checked={form.signup_enabled !== false}
            onChange={(e) => setForm((f) => ({ ...f, signup_enabled: e.target.checked }))}
          />
          Permitir inscripción (que la gente se apunte)
        </label>
        <p className="mt-1 text-xs text-gray-400">
          Desmárcalo para una <b>actividad informativa</b>: solo aparecerá en el calendario para
          avisar, sin apuntarse (y el precio será solo informativo).
        </p>
      </div>
      <div>
        <label className="label" htmlFor="activity_id">Tipo de actividad</label>
        <select id="activity_id" name="activity_id" required className="input" value={form.activity_id} onChange={onChange}>
          <option value="">Selecciona…</option>
          {activities.map((a) => (
            <option key={a.id} value={a.id}>{a.name} ({a.pay})</option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="price">Precio (€)</label>
          <input
            id="price"
            name="price"
            type="number"
            min="0"
            step="0.01"
            disabled={isFree}
            placeholder="0 = gratis · vacío = sin definir"
            className="input disabled:bg-gray-100 dark:disabled:bg-gray-700"
            value={isFree ? "0" : form.price}
            onChange={onChange}
          />
          <p className="mt-1 text-xs text-gray-400">Déjalo vacío si no lo sabes: se mostrará «Sin definir».</p>
          {!hasPrice && (
            <label className="mt-2 flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
              <input
                type="checkbox"
                checked={isFreeChecked}
                disabled={isFree}
                onChange={(e) => {
                  if (e.target.checked) {
                    setForm((f) => ({ ...f, price: "0" }));
                  } else {
                    setForm((f) => ({ ...f, price: "" }));
                  }
                }}
              />
              Gratis
            </label>
          )}
        </div>
        <div>
          <label className="label" htmlFor="date_activity">Fecha y hora</label>
          <input
            id="date_activity"
            name="date_activity"
            type="datetime-local"
            required
            className="input"
            value={dateValue}
            onChange={onChange}
          />
        </div>
      </div>
      {form.signup_enabled !== false && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="signup_deadline">Fin de inscripciones (opcional)</label>
            <input
              id="signup_deadline"
              name="signup_deadline"
              type="date"
              className="input"
              value={form.signup_deadline ? String(form.signup_deadline).slice(0, 10) : ""}
              onChange={onChange}
            />
          </div>
          <div>
            <label className="label" htmlFor="capacity">Aforo / plazas (opcional)</label>
            <input
              id="capacity"
              name="capacity"
              type="number"
              min="1"
              step="1"
              placeholder="vacío = sin límite"
              className="input"
              value={form.capacity}
              onChange={onChange}
            />
            <p className="mt-1 text-xs text-gray-400">Si se llena, la gente podrá apuntarse a la <b>lista de espera</b>.</p>
          </div>
        </div>
      )}
      {form.signup_enabled !== false && Number(form.price) > 0 && (
        <>
          <div>
            <label className="label" htmlFor="payment_method_id">Método de pago</label>
            <select
              id="payment_method_id"
              name="payment_method_id"
              className="input"
              value={form.payment_method_id}
              onChange={onChange}
            >
              <option value="">Selecciona…</option>
              {methods.filter((m) => m.active).map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="payment_details">Datos de pago (tus datos)</label>
            <input
              id="payment_details"
              name="payment_details"
              placeholder="Ej.: Bizum 600 000 000 / IBAN ES12 3456…"
              className="input"
              value={form.payment_details}
              onChange={onChange}
            />
            <p className="mt-1 text-xs text-gray-400">Tus datos de pago (Bizum, IBAN…); solo los verá quien se apunte.</p>
          </div>
          <div>
            <label className="label" htmlFor="payment_link">Enlace de pago (opcional)</label>
            <input
              id="payment_link"
              name="payment_link"
              type="url"
              placeholder="https://… (Bizum del banco, Revolut, transferencia…)"
              className="input"
              value={form.payment_link}
              onChange={onChange}
            />
            <p className="mt-1 text-xs text-gray-400">Si lo rellenas, el comprador verá un botón «Pagar online» sin ver tus datos.</p>
          </div>
        </>
      )}
      <div>
        <label className="label">Icono del evento</label>
        <IconPicker
          icons={EVENT_ICONS}
          value={form.icon}
          onChange={(icon) => setForm((f) => ({ ...f, icon }))}
          label="Icono del evento"
        />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button type="submit" className="btn btn-primary" disabled={saving}>
        {saving ? "Guardando…" : submitLabel}
      </button>
    </form>
  );
}
