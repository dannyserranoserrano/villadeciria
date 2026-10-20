import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { createReserve, deleteEvent, getEvent, listReservesForEvent, listEventWaitlist, joinEventWaitlist, leaveEventWaitlist, updateReserveGuests } from "@/lib/api";
import { deleteEventImage, getEventImages, queueEmail } from "@/lib/siteApi";
import { deleteEventImageObject, promoteEventImages, uploadEventImageDirect } from "@/lib/media";
import { useAuth } from "@/lib/authContext";
import { formatDate, formatPrice } from "@/lib/format";
import ImageLightbox from "@/components/site/ImageLightbox";
import ShareButtons from "@/components/site/ShareButtons";
import EventJsonLd from "@/components/site/EventJsonLd";
import BackButton from "@/components/layout/BackButton";
import LegalNotice from "@/components/site/LegalNotice";
import { confetti } from "@/lib/confetti";

export default function EventDetail() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const [event, setEvent] = useState(null);
  const [reserves, setReserves] = useState([]);
  const [waitlist, setWaitlist] = useState([]);
  const [images, setImages] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [promoting, setPromoting] = useState(false);
  const [progress, setProgress] = useState(null);
  const [lightbox, setLightbox] = useState(null);
  const [consent, setConsent] = useState(false);
  const [guestOpen, setGuestOpen] = useState(false);
  const [guestText, setGuestText] = useState("");
  const [savingGuests, setSavingGuests] = useState(false);

  const load = useCallback(async () => {
    try {
      const [ev, rs, imgs, wl] = await Promise.all([
        getEvent(eventId),
        listReservesForEvent(eventId).catch(() => []),
        getEventImages(eventId).catch(() => []),
        listEventWaitlist(eventId).catch(() => []),
      ]);
      setEvent(ev);
      setReserves(rs);
      setImages(imgs);
      setWaitlist(wl);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    load();
  }, [load]);

  const isReserved = Boolean(user && reserves.some((r) => r.user_id === user.id));
  const canManage = isAdmin || (user && event?.user_create_id === user.id);
  const signupClosed = event?.signup_deadline
    ? String(event.signup_deadline).slice(0, 10) < new Date().toISOString().slice(0, 10)
    : false;
  const capacity = event?.capacity ?? null;
  // Ocupación = personas inscritas + sus acompañantes.
  const peopleCount = reserves.reduce((n, r) => n + 1 + (Array.isArray(r.guests) ? r.guests.length : 0), 0);
  const isFull = capacity != null && peopleCount >= capacity;
  const myReserve = user ? reserves.find((r) => r.user_id === user.id) : null;
  const myWaitIdx = user ? waitlist.findIndex((w) => w.user_id === user.id) : -1;
  const onWaitlist = myWaitIdx >= 0;

  useEffect(() => {
    if (myReserve && Array.isArray(myReserve.guests) && myReserve.guests.length) {
      setGuestText(myReserve.guests.join("\n"));
      setGuestOpen(true);
    } else {
      setGuestText("");
      setGuestOpen(false);
    }
  }, [myReserve?.id, myReserve?.guests]);

  const handleReserve = async () => {
    setError("");
    setMessage("");
    try {
      await createReserve(eventId, user.id);
      confetti();
      setMessage("¡Te has inscrito! Nos vemos allí.");
      // Correo de confirmación (no bloquea la inscripción si falla).
      if (user.email) {
        queueEmail({
          to_email: user.email,
          subject: `Confirmación: te has inscrito en "${event.name}"`,
          html: `<h2 style="margin:0 0 8px">Inscripción confirmada</h2>
            <p>Te has inscrito en <b>${event.name}</b> (${formatDate(event.date_activity)}).</p>
            <p><a href="${window.location.origin}/eventos/${eventId}">Ver el evento</a></p>`,
        }).catch(() => {});
      }
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  const saveGuests = async () => {
    setError("");
    setMessage("");
    if (!myReserve) return;
    const guests = guestText.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 20);
    const current = Array.isArray(myReserve.guests) ? myReserve.guests.length : 0;
    if (capacity != null && peopleCount - 1 - current + 1 + guests.length > capacity) {
      return setError("El aforo del evento no permite tantos acompañantes.");
    }
    setSavingGuests(true);
    try {
      await updateReserveGuests(myReserve.id, guests);
      setMessage("Acompañantes guardados.");
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingGuests(false);
    }
  };

  const handleJoinWaitlist = async () => {
    setError("");
    setMessage("");
    try {
      await joinEventWaitlist(eventId, user.id);
      setMessage("Te has apuntado a la lista de espera. Te avisaremos si se libera plaza.");
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  const handleLeaveWaitlist = async () => {
    setError("");
    setMessage("");
    try {
      await leaveEventWaitlist(eventId, user.id);
      setMessage("Has salido de la lista de espera.");
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("¿Seguro que quieres borrar este evento?")) return;
    try {
      await deleteEvent(eventId);
      navigate("/eventos");
    } catch (e) {
      setError(e.message);
    }
  };

  const handleUploadImages = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    setError("");
    setMessage("");
    setProgress({ done: 0, total: files.length, errors: 0 });
    let done = 0;
    let errors = 0;
    for (const file of files) {
      try {
        // Sube directo a R2 y el servidor convierte a WebP y crea la fila.
        await uploadEventImageDirect(file, eventId);
        done++;
      } catch {
        errors++;
      }
      setProgress({ done, total: files.length, errors });
    }
    setUploading(false);
    setProgress(null);
    e.target.value = "";
    // Refrescamos: las imágenes guardadas en el servidor aparecen aunque se
    // haya perdido alguna respuesta por red.
    await load();
    if (errors === 0) {
      setMessage(`${done} imagen${done !== 1 ? "es" : ""} subida${done !== 1 ? "s" : ""} y convertida${done !== 1 ? "s" : ""} a WebP.`);
    } else if (done === 0) {
      setError(`No se pudo subir ninguna imagen (${errors} con error). Revisa tu conexión e inténtalo de nuevo.`);
    } else {
      setMessage(`${done} subida(s) correctamente, ${errors} con error.`);
    }
  };

  const handleDeleteImage = async (im) => {
    if (!window.confirm("¿Quitar esta imagen del evento?")) return;
    try {
      // Borra también el objeto de R2 (sin bloquear si falla).
      await deleteEventImageObject(im.image).catch(() => {});
      await deleteEventImage(im.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handlePromoteImages = async () => {
    if (
      !window.confirm(
        `¿Añadir las fotos de «${event.name}» a la galería «Eventos realizados»?\n\nNo se quitan del evento.`,
      )
    )
      return;
    setPromoting(true);
    setError("");
    setMessage("");
    try {
      const r = await promoteEventImages(eventId);
      setMessage(
        r.added
          ? `${r.added} foto(s) añadida(s) a «Eventos realizados».`
          : "Las fotos ya estaban en «Eventos realizados».",
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setPromoting(false);
    }
  };

  const shareUrl = `${window.location.origin}/eventos/${eventId}`;

  const addToCalendar = () => {
    if (!event?.date_activity) return;
    const icsDate = (d) => new Date(d).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const start = new Date(event.date_activity);
    const end = new Date(start.getTime() + 2 * 3600 * 1000);
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Villa de Ciria//ES",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      `UID:evento-${event.id}@villadeciria.com`,
      `DTSTAMP:${icsDate(new Date())}`,
      `DTSTART:${icsDate(start)}`,
      `DTEND:${icsDate(end)}`,
      `SUMMARY:${String(event.name || "").replace(/[,;]/g, "")}`,
      `DESCRIPTION:${String(event.description || "").replace(/\n/g, "\\n")}`,
      "LOCATION:Ciria, Soria",
      `URL:${shareUrl}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${String(event.name || "evento").replace(/[^\w\-]+/g, "_")}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <p className="mx-auto max-w-3xl px-4 py-16 text-gray-400">Cargando…</p>;
  if (!event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-gray-500 dark:text-gray-400">Evento no encontrado.</p>
        <Link to="/eventos" className="btn btn-primary mt-4">Volver</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <EventJsonLd event={event} image={images?.[0]?.image} />
      <BackButton to="/eventos" />

      <div className="card mt-4 p-6">
        <p className="text-xs font-medium uppercase tracking-wide text-primary">
          {event.activities?.icon && <i className={`${event.activities.icon} mr-1`} />}
          {event.activities?.name} ({event.activities?.pay})
        </p>
        <h1 className="mt-1 flex items-center gap-3 text-3xl">
          {event.icon && <i className={`${event.icon} text-primary`} />} {event.name}
        </h1>
        <dl className="mt-4 grid gap-2 text-sm">
          <div className="flex gap-2">
            <dt className="w-40 font-medium text-gray-500 dark:text-gray-400">Fecha</dt>
            <dd>{formatDate(event.date_activity)}</dd>
          </div>
          {event.signup_deadline && (
            <div className="flex gap-2">
              <dt className="w-40 font-medium text-gray-500 dark:text-gray-400">Fin de inscripciones</dt>
              <dd>{new Date(event.signup_deadline).toLocaleDateString("es")}</dd>
            </div>
          )}
          <div className="flex gap-2">
            <dt className="w-40 font-medium text-gray-500 dark:text-gray-400">Precio</dt>
            <dd>{formatPrice(event.price)}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="w-40 font-medium text-gray-500 dark:text-gray-400">Descripción</dt>
            <dd>{event.description}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="w-40 font-medium text-gray-500 dark:text-gray-400">Creado por</dt>
            <dd>
              {event.profiles
                ? `${event.profiles.name} ${event.profiles.surname || ""}`.trim()
                : "Usuario eliminado"}
            </dd>
          </div>
          {Number(event.price) > 0 && event.payment_methods && (
            <div className="flex gap-2">
              <dt className="w-40 font-medium text-gray-500 dark:text-gray-400">Método de pago</dt>
              <dd>
                {event.payment_methods.name}
                {event.payment_link ? "" : event.payment_details ? ` — ${event.payment_details}` : ""}
              </dd>
            </div>
          )}
        </dl>

        {event.signup_enabled !== false && Number(event.price) > 0 && (
          <div className="mt-4">
            <LegalNotice>
              Evento de pago: la web <b>no recoge dinero</b>. El pago se hace directamente con el organizador
              {event.payment_methods?.name ? ` (${event.payment_methods.name})` : ""}.
            </LegalNotice>
          </div>
        )}

        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
        {message && <p className="mt-4 text-sm text-emerald-600">{message}</p>}

        <div className="mt-6 flex flex-wrap gap-2">
          {event.signup_enabled === false ? (
            <span className="rounded-button bg-gray-100 px-3 py-2 text-sm text-gray-500 dark:bg-gray-700 dark:text-gray-300">
              Actividad informativa — no hace falta apuntarse
            </span>
          ) : user ? (
            isReserved ? (
              <span className="rounded-button bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                Ya estás inscrito
              </span>
            ) : signupClosed ? (
              <span className="rounded-button bg-gray-100 px-3 py-2 text-sm text-gray-500 dark:bg-gray-700 dark:text-gray-300">
                Inscripciones cerradas
              </span>
            ) : isFull ? (
              onWaitlist ? (
                <>
                  <span className="rounded-button bg-amber-50 px-3 py-2 text-sm text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                    En lista de espera (n.º {myWaitIdx + 1})
                  </span>
                  <button type="button" onClick={handleLeaveWaitlist} className="btn btn-outline">
                    Salir de la lista
                  </button>
                </>
              ) : (
                <button type="button" onClick={handleJoinWaitlist} className="btn btn-outline">
                  <i className="ri-time-line" /> Apuntarme a la lista de espera
                </button>
              )
            ) : (
              <button type="button" onClick={handleReserve} className="btn btn-success">
                Inscribirme
              </button>
            )
          ) : signupClosed ? (
            <span className="rounded-button bg-gray-100 px-3 py-2 text-sm text-gray-500 dark:bg-gray-700 dark:text-gray-300">
              Inscripciones cerradas
            </span>
          ) : isFull ? (
            <Link to="/login" className="btn btn-outline">Entra para apuntarte a la lista de espera</Link>
          ) : (
            <Link to="/login" className="btn btn-primary">Entra para inscribirte</Link>
          )}

          {canManage && (
            <>
              <Link to={`/eventos/${event.id}/editar`} className="btn btn-outline">Modificar</Link>
              {isAdmin && (
                <button type="button" onClick={handleDelete} className="btn btn-danger">Borrar</button>
              )}
            </>
          )}
          <button type="button" onClick={addToCalendar} className="btn btn-outline">
            <i className="ri-calendar-line" /> Añadir a mi calendario
          </button>
          <ShareButtons url={shareUrl} text={`¡Mira este evento en Villa de Ciria: ${event.name}!`} />
          {event.signup_enabled !== false && Number(event.price) > 0 && event.payment_link && (
            <a href={event.payment_link} target="_blank" rel="noopener noreferrer" className="btn btn-success">
              <i className="ri-secure-payment-line" /> Pagar online
            </a>
          )}
        </div>

        {user && isReserved && myReserve && (
          <div className="mt-4 rounded-lg border border-gray-200 p-4 dark:border-gray-700">
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-200">
              <input
                type="checkbox"
                checked={guestOpen}
                onChange={(e) => {
                  setGuestOpen(e.target.checked);
                  if (!e.target.checked) setGuestText("");
                }}
              />
              <i className="ri-group-line text-primary" /> Voy con más gente (añadir acompañantes)
            </label>
            {guestOpen && (
              <div className="mt-3 space-y-2">
                <p className="text-xs text-gray-500 dark:text-gray-400">Escribe un nombre por línea (máx. 20).</p>
                <textarea
                  className="input"
                  rows={3}
                  value={guestText}
                  onChange={(e) => setGuestText(e.target.value)}
                  placeholder={"Juan Pérez\nAna García"}
                  data-testid="guest-names"
                />
                <button type="button" className="btn btn-primary" disabled={savingGuests} onClick={saveGuests}>
                  {savingGuests ? "Guardando…" : "Guardar acompañantes"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {event.signup_enabled !== false && (
        <div className="card mt-6 p-6">
          <h2 className="mb-3 text-xl">Participantes ({peopleCount}{capacity != null ? `/${capacity}` : ""})</h2>
          {capacity != null && (
            <p className="mb-2 text-sm text-gray-500 dark:text-gray-400">
              {isFull ? "Aforo completo." : `Quedan ${capacity - peopleCount} plaza(s).`}
            </p>
          )}
          {canManage && waitlist.length > 0 && (
            <p className="mb-2 text-sm text-amber-600 dark:text-amber-400">
              En lista de espera: {waitlist.length}
            </p>
          )}
          {reserves.length === 0 ? (
            <p className="text-sm text-gray-400">Aún no hay inscritos.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {reserves.map((r) => (
                <li key={r.id}>
                  {r.profiles?.name} {r.profiles?.surname}
                  {Array.isArray(r.guests) && r.guests.length > 0 && (
                    <span className="text-gray-400"> + {r.guests.length} ({r.guests.join(", ")})</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="card mt-6 p-6">
        <h2 className="mb-3 text-xl">Imágenes del evento ({images.length})</h2>
        {canManage && (
          <div className="mb-4 space-y-2">
            <label className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input type="checkbox" className="mt-1 h-4 w-4" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>
                Confirmo que tengo permiso de los padres/tutores si aparecen menores de edad en las imágenes que subo.
              </span>
            </label>
            <input
              type="file"
              accept="image/*"
              multiple
              className="input"
              onChange={handleUploadImages}
              disabled={uploading || !consent}
            />
            {uploading && (
              <p className="mt-1 flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                Subiendo {progress?.done ?? 0}/{progress?.total ?? 0}… (convirtiendo a WebP)
              </p>
            )}
            {images.length > 0 && (
              <button
                type="button"
                onClick={handlePromoteImages}
                className="btn btn-outline"
                disabled={promoting}
              >
                <i className="ri-gallery-line" />{" "}
                {promoting ? "Añadiendo…" : "Añadir a Eventos realizados"}
              </button>
            )}
          </div>
        )}
        {images.length === 0 ? (
          <p className="text-sm text-gray-400">Aún no hay imágenes.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {images.map((im, i) => (
              <div key={im.id} className="group relative overflow-hidden rounded-lg">
                <button
                  onClick={() =>
                    setLightbox({
                      src: im.image,
                      alt: event.name,
                      title: event.name,
                      images: images.map((x) => x.image),
                      index: i,
                    })
                  }
                >
                  <img src={im.image} alt="" className="h-28 w-full object-cover" />
                </button>
                {canManage && (
                  <button
                    onClick={() => handleDeleteImage(im)}
                    className="absolute right-1 top-1 hidden rounded-full bg-red-600 px-2 py-1 text-xs text-white group-hover:block"
                  >
                    Quitar
                  </button>
                )}
                <p className="mt-1 truncate text-[10px] text-gray-400">
                  {im.profiles ? `Subida por ${im.profiles.name}` : ""}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <ImageLightbox
        src={lightbox?.src}
        alt={lightbox?.alt}
        title={lightbox?.title}
        images={lightbox?.images}
        index={lightbox?.index}
        onClose={() => setLightbox(null)}
      />
    </div>
  );
}
