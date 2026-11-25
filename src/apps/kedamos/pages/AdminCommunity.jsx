import { useEffect, useState } from "react";
import {
  addCommunityLink,
  deleteCommunityLink,
  getCommunityLinks,
  updateCommunityLink,
} from "@/lib/siteApi";
import WhatsappPanel from "@/components/admin/WhatsappPanel";
import EmailsPanel from "@/components/admin/EmailsPanel";
import { getWhatsappGroups } from "@/lib/media";
import IconPicker from "@/components/admin/IconPicker";
import { SITE_ICONS } from "@/apps/web/config";
import useFlash from "@/lib/useFlash";
import BackButton from "@/components/layout/BackButton";

export default function AdminCommunity() {
  const [links, setLinks] = useState([]);
  const [tab, setTab] = useState("emails");
  const { msg: message, error, setError, ok } = useFlash();
  const [form, setForm] = useState({ name: "", description: "", url: "", icon: "ri-whatsapp-line", chat_id: "", receive_media: false, visible: true });
  const [editId, setEditId] = useState(null);
  const [waGroups, setWaGroups] = useState([]);

  const load = () => getCommunityLinks().then(setLinks).catch((e) => setError(e.message));
  useEffect(() => {
    load();
    getWhatsappGroups()
      .then((gs) => setWaGroups(Array.isArray(gs) ? gs.filter((g) => g.id) : []))
      .catch(() => {});
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (editId) {
        await updateCommunityLink(editId, form);
        ok("Grupo actualizado.", 4000);
      } else {
        await addCommunityLink({ ...form, position: links.length });
        ok("Grupo añadido.", 4000);
      }
      setForm({ name: "", description: "", url: "", icon: "ri-whatsapp-line", chat_id: "", receive_media: false, visible: true });
      setEditId(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEdit = (l) => {
    setEditId(l.id);
    setForm({
      name: l.name,
      description: l.description || "",
      url: l.url || "",
      icon: l.icon || "ri-whatsapp-line",
      chat_id: l.chat_id || "",
      receive_media: Boolean(l.receive_media),
      visible: l.visible !== false,
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("¿Eliminar este grupo?")) return;
    try {
      await deleteCommunityLink(id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <BackButton fallback="/admin" />
      <h1 className="mb-2 text-3xl">Notificaciones</h1>
      <p className="mb-6 text-gray-600 dark:text-gray-400">
        Emails, el grupo de WhatsApp del pueblo y los grupos/canales.
      </p>
      {message && <p className="mb-4 rounded bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">{message}</p>}
      {error && <p className="mb-4 rounded bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">{error}</p>}

      <div className="mb-4 flex flex-wrap gap-2">
        {[
          { id: "emails", label: "Emails", icon: "ri-mail-send-line" },
          { id: "whatsapp", label: "WhatsApp", icon: "ri-whatsapp-line" },
          { id: "grupos", label: "Configuración de Grupos", icon: "ri-group-line" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`btn ${tab === t.id ? "btn-primary" : "btn-outline"}`}
          >
            <i className={t.icon} /> {t.label}
          </button>
        ))}
      </div>

      {tab === "emails" && (
        <div className="card p-6">
          <EmailsPanel />
        </div>
      )}

      {tab === "whatsapp" && (
        <div className="card p-6">
          <WhatsappPanel />
        </div>
      )}

      {tab === "grupos" && (
        <>
          <form onSubmit={onSubmit} className="card mb-6 grid gap-3 p-6 sm:grid-cols-2">
            <input className="input" placeholder="Nombre del grupo" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <input className="input" placeholder="Descripción" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <input className="input sm:col-span-2" placeholder="URL de invitación (opcional; https://chat.whatsapp.com/...)" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
            <input
              className="input sm:col-span-2"
              list="wa-groups"
              placeholder="Id del grupo de WhatsApp (p. ej. 1203...@g.us); elige de la lista si aparece"
              value={form.chat_id}
              onChange={(e) => setForm({ ...form, chat_id: e.target.value })}
            />
            <datalist id="wa-groups">
              {waGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name || "(sin nombre)"}
                </option>
              ))}
            </datalist>
            <div className="flex flex-col gap-2 sm:col-span-2 sm:flex-row sm:gap-6">
              <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                <input type="checkbox" checked={form.visible} onChange={(e) => setForm({ ...form, visible: e.target.checked })} />
                Mostrar en Comunidad
              </label>
              <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                <input type="checkbox" checked={form.receive_media} onChange={(e) => setForm({ ...form, receive_media: e.target.checked })} />
                Recibir fotos y vídeos de este grupo (se gestionan en «Gestión de Archivos»)
              </label>
            </div>
            <div className="sm:col-span-2">
              <label className="label">Icono del grupo</label>
              <IconPicker
                icons={SITE_ICONS}
                value={form.icon}
                onChange={(icon) => setForm({ ...form, icon })}
                label="Icono del grupo"
              />
            </div>
            <div className="flex gap-2 sm:col-span-2">
              <button type="submit" className="btn btn-success">{editId ? "Guardar" : "Añadir grupo"}</button>
              {editId && (
                <button type="button" className="btn btn-outline" onClick={() => { setEditId(null); setForm({ name: "", description: "", url: "", icon: "ri-whatsapp-line", chat_id: "", receive_media: false, visible: true }); }}>
                  Cancelar
                </button>
              )}
            </div>
          </form>

          <div className="card divide-y divide-gray-100">
            {links.map((l) => (
              <div key={l.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <i className={`${l.icon || "ri-whatsapp-line"} shrink-0 text-2xl text-emerald-600`} />
                  <div className="min-w-0">
                    <div className="flex min-w-0 items-center gap-2">
                      <p className="truncate font-medium text-gray-800 dark:text-gray-100">{l.name}</p>
                      {l.visible === false && (
                        <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                          Oculta
                        </span>
                      )}
                      {l.receive_media && !l.chat_id && (
                        <span className="shrink-0 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-medium text-red-700 dark:bg-red-900/40 dark:text-red-300">
                          Falta id de WhatsApp
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-gray-400">{l.url || "sin enlace para compartir"}</p>
                  </div>
                </div>
                <div className="flex shrink-0 gap-2 self-end sm:self-auto">
                  <button
                    className="btn btn-outline btn-compact"
                    title="Editar grupo"
                    aria-label="Editar grupo"
                    onClick={() => handleEdit(l)}
                  >
                    <i className="ri-edit-line" aria-hidden="true" />
                    <span className="hidden md:inline">Editar</span>
                  </button>
                  <button
                    className="btn btn-danger btn-compact"
                    title="Borrar grupo"
                    aria-label="Borrar grupo"
                    onClick={() => handleDelete(l.id)}
                  >
                    <i className="ri-delete-bin-line" aria-hidden="true" />
                    <span className="hidden md:inline">Borrar</span>
                  </button>
                </div>
              </div>
            ))}
            {links.length === 0 && <p className="p-4 text-sm text-gray-400">No hay grupos.</p>}
          </div>
        </>
      )}
    </div>
  );
}
