import { useEffect, useState } from "react";
import { getWhatsappMedia, approveWhatsappMedia, rejectWhatsappMedia, uploadWhatsappMediaToYouTube, deleteWhatsappMedia } from "@/lib/media";
import { getCommunityLinks, getGalleryCategories, getSubcategories, updateCommunityLink } from "@/lib/siteApi";
import SocialComposer from "@/components/site/SocialComposer";
import ImageLightbox from "@/components/site/ImageLightbox";

const TABS = [
  { id: "pending", label: "Pendientes" },
  { id: "approved", label: "Publicadas" },
  { id: "rejected", label: "Rechazadas" },
];

// Bandeja de fotos/vídeos enviados al grupo de WhatsApp.
export default function MediaInboxPanel() {
  const [tab, setTab] = useState("pending");
  const [items, setItems] = useState([]);
  const [cats, setCats] = useState([]);
  const [subs, setSubs] = useState({});
  const [sel, setSel] = useState({});
  const [busy, setBusy] = useState(false);
  const [ytBusy, setYtBusy] = useState(null);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [links, setLinks] = useState([]);
  const [linkBusy, setLinkBusy] = useState(null);
  const [linkMsg, setLinkMsg] = useState("");
  const [viewerIndex, setViewerIndex] = useState(null);

  const mediaLinks = links;
  const groupName = (chatId) => links.find((l) => l.chat_id === chatId)?.name || "Grupo";

  const load = () => getWhatsappMedia(tab).then(setItems).catch((e) => setError(e.message));

  const toggleMedia = async (l, enabled) => {
    setLinkBusy(l.id);
    setError("");
    setLinkMsg("");
    try {
      await updateCommunityLink(l.id, { receive_media: enabled });
      setLinks((xs) => xs.map((x) => (x.id === l.id ? { ...x, receive_media: enabled } : x)));
      setLinkMsg(enabled ? `«${l.name}» enviará fotos y vídeos.` : `«${l.name}» ya no enviará fotos y vídeos.`);
    } catch (e) {
      setError(e.message);
    } finally {
      setLinkBusy(null);
    }
  };

  useEffect(() => {
    getCommunityLinks().then(setLinks).catch(() => {});
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const cs = await getGalleryCategories();
        setCats(cs);
        const entries = await Promise.all(cs.map((c) => getSubcategories(c.key).then((s) => [c.key, s || []])));
        setSubs(Object.fromEntries(entries));
      } catch (e) {
        setError(e.message);
      }
    })();
  }, []);

  useEffect(() => {
    setViewerIndex(null);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const setItemSel = (id, patch) => setSel((s) => ({ ...s, [id]: { ...s[id], ...patch } }));

  const onApprove = async (m) => {
    const s = sel[m.id] || {};
    if (!s.category) return setError("Elige una categoría antes de publicar.");
    setError("");
    setMsg("");
    setBusy(true);
    try {
      await approveWhatsappMedia(m.id, s.category, s.group_title || "");
      setMsg("Publicada en la galería.");
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const onReject = async (m) => {
    if (!window.confirm("¿Rechazar esta imagen? No se publicará.")) return;
    setError("");
    setMsg("");
    try {
      await rejectWhatsappMedia(m.id);
      setMsg("Rechazada.");
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const onYouTube = async (m) => {
    setError("");
    setMsg("");
    setYtBusy(m.id);
    try {
      const r = await uploadWhatsappMediaToYouTube(m.id);
      setMsg(`Vídeo subido a YouTube (${r.url}). Edítalo y publícalo desde YouTube Studio.`);
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setYtBusy(null);
    }
  };

  const onDelete = async (m) => {
    if (!window.confirm("¿Borrar este elemento de la bandeja? Se elimina también el archivo.")) return;
    setError("");
    setMsg("");
    try {
      await deleteWhatsappMedia(m.id);
      setMsg("Borrado.");
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const imageItems = items.filter((m) => m.media_type === "image" && m.media_url);

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
        <p className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-200">
          <i className="ri-whatsapp-line mr-1 text-emerald-600" /> Grupos de los que recibir fotos y vídeos
        </p>
        {mediaLinks.length === 0 ? (
          <p className="text-xs text-gray-500 dark:text-gray-400">
            No hay grupos. Añádelos en <b>Notificaciones → Configuración de Grupos</b>.
          </p>
        ) : (
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            {mediaLinks.map((l) => (
              <label
                key={l.id}
                className={`inline-flex items-center gap-2 text-sm ${
                  l.chat_id ? "cursor-pointer text-gray-700 dark:text-gray-200" : "text-gray-500 dark:text-gray-400"
                }`}
              >
                <input
                  type="checkbox"
                  checked={Boolean(l.receive_media)}
                  disabled={linkBusy === l.id}
                  onChange={(e) => toggleMedia(l, e.target.checked)}
                />
                <i className={`${l.icon || "ri-whatsapp-line"} ${l.chat_id ? "text-emerald-600" : "text-gray-400"}`} />
                <span className="truncate">{l.name}</span>
                {!l.chat_id && (
                  <span className="shrink-0 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                    falta id de WhatsApp
                  </span>
                )}
              </label>
            ))}
          </div>
        )}
        {mediaLinks.length > 0 && (
          <p className="mt-2 text-xs text-gray-400">
            Puedes marcar varios grupos a la vez. Para los que indican «falta id de WhatsApp», añade el id en{" "}
            <b>Notificaciones → Configuración de Grupos</b>.
          </p>
        )}
        {linkMsg && <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">{linkMsg}</p>}
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)} className={`btn ${tab === t.id ? "btn-primary" : "btn-outline"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {msg && <p className="text-sm text-emerald-600 dark:text-emerald-400">{msg}</p>}
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      {items.length === 0 && (
        <p className="text-sm text-gray-500 dark:text-gray-400">
          No hay imágenes {tab === "pending" ? "pendientes" : tab === "approved" ? "publicadas" : "rechazadas"}.
        </p>
      )}

      <div className="space-y-4">
        {items.map((m) => {
          const isImage = m.media_type === "image";
          const s = sel[m.id] || {};
          const catSubs = s.category ? subs[s.category] || [] : [];
          return (
            <div key={m.id} className="flex flex-col gap-4 rounded-lg border border-gray-200 p-4 dark:border-gray-700 sm:flex-row">
              <div className="sm:w-48 sm:shrink-0">
                {isImage ? (
                  <button
                    type="button"
                    onClick={() => setViewerIndex(Math.max(0, imageItems.findIndex((x) => x.id === m.id)))}
                    aria-label="Ver la foto en grande con zoom"
                    title="Ver en grande con zoom"
                    className="relative block h-40 w-full overflow-hidden rounded-lg bg-gray-100 focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-800"
                  >
                    <img src={m.media_url} alt="" loading="lazy" className="h-40 w-full rounded-lg object-cover" />
                    <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-1 text-xs text-white">
                      <i className="ri-zoom-in-line" /> Ampliar
                    </span>
                  </button>
                ) : m.media_type === "video" && m.media_url ? (
                  <video src={m.media_url} controls preload="metadata" className="h-40 w-full rounded-lg bg-black object-cover" />
                ) : (
                  <div className="flex h-40 w-full items-center justify-center rounded-lg bg-gray-100 text-gray-400 dark:bg-gray-800">
                    <i className="ri-file-line text-4xl" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                  <i className="ri-user-line" />
                  <span className="truncate">{m.author_name || m.author || "Desconocido"}</span>
                  <span>·</span>
                  <span>{new Date(m.created_at).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" })}</span>
                  {m.chat_id && (
                    <>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <i className="ri-whatsapp-line" /> {groupName(m.chat_id)}
                      </span>
                    </>
                  )}
                  {!isImage && <span className="rounded bg-gray-100 px-2 py-0.5 text-xs dark:bg-gray-800">{m.media_type}</span>}
                  {m.media_url && (
                    <a
                      href={m.media_url}
                      download
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary underline"
                    >
                      <i className="ri-download-line" /> Descargar
                    </a>
                  )}
                </div>
                {m.caption && (
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm text-gray-700 dark:text-gray-300">{m.caption}</p>
                )}

                {tab === "pending" && isImage && (
                  <div className="mt-3 flex flex-wrap items-end gap-2">
                    <div>
                      <label className="label" htmlFor={`cat-${m.id}`}>Categoría</label>
                      <select id={`cat-${m.id}`} className="input" value={s.category || ""} onChange={(e) => setItemSel(m.id, { category: e.target.value, group_title: "" })}>
                        <option value="">— Elegir —</option>
                        {cats.map((c) => (
                          <option key={c.key} value={c.key}>{c.title}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="label" htmlFor={`sub-${m.id}`}>Subcategoría</label>
                      <select id={`sub-${m.id}`} className="input" value={s.group_title || ""} onChange={(e) => setItemSel(m.id, { group_title: e.target.value })} disabled={!s.category}>
                        <option value="">— Ninguna —</option>
                        {catSubs.map((sc) => (
                          <option key={sc.id} value={sc.title}>{sc.title}</option>
                        ))}
                      </select>
                    </div>
                    <button type="button" className="btn btn-primary" disabled={busy} onClick={() => onApprove(m)}>
                      <i className="ri-check-line" /> Publicar
                    </button>
                    <button type="button" className="btn btn-outline" onClick={() => onReject(m)}>
                      <i className="ri-close-line" /> Rechazar
                    </button>
                  </div>
                )}
                {!isImage && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {m.youtube_id ? (
                      <a href={`https://youtu.be/${m.youtube_id}`} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
                        <i className="ri-youtube-line" /> Ver en YouTube
                      </a>
                    ) : (
                      <button type="button" className="btn btn-outline" disabled={ytBusy === m.id} onClick={() => onYouTube(m)}>
                        <i className="ri-youtube-line" /> {ytBusy === m.id ? "Subiendo…" : "Subir a YouTube (borrador)"}
                      </button>
                    )}
                    <button type="button" className="btn btn-outline" onClick={() => onDelete(m)}>
                      <i className="ri-delete-bin-line" /> Borrar
                    </button>
                  </div>
                )}
                {tab === "approved" && isImage && (
                  <SocialComposer title={m.caption || "Foto de Villa de Ciria"} description={m.caption || ""} url="https://villadeciria.com/#galeria" imageUrl={m.media_url} />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {viewerIndex !== null && imageItems[viewerIndex] && (
        <ImageLightbox
          src={imageItems[viewerIndex].media_url}
          alt={imageItems[viewerIndex].caption || "Foto recibida por WhatsApp"}
          title={imageItems[viewerIndex].caption || imageItems[viewerIndex].author_name || "Foto recibida por WhatsApp"}
          images={imageItems.map((m) => m.media_url)}
          index={viewerIndex}
          onClose={() => setViewerIndex(null)}
          review
        />
      )}
    </div>
  );
}
