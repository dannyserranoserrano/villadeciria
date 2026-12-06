import { useEffect, useState } from "react";
import { getSystemStatus, telegramTest, alertTest, reindexAssistant, getReindexStatus } from "@/lib/media";
import useFlash from "@/lib/useFlash";
import Flash from "@/components/admin/Flash";
import BackButton from "@/components/layout/BackButton";

const Dot = ({ ok, label }) => (
  <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ${ok ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300" : "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"}`}>
    <i className={ok ? "ri-checkbox-circle-fill" : "ri-close-circle-fill"} /> {label}
  </span>
);

export default function AdminEstado() {
  const [s, setS] = useState(null);
  const { error, setError, reset } = useFlash();
  const [tgMsg, setTgMsg] = useState("");
  const [alertMsg, setAlertMsg] = useState("");
  const [reindexMsg, setReindexMsg] = useState("");
  const [reindexing, setReindexing] = useState(false);

  const load = () => {
    reset();
    getSystemStatus().then(setS).catch((e) => setError(e.message));
  };
  useEffect(() => {
    load();
  }, []);

  const onTelegramTest = async () => {
    setTgMsg("");
    try {
      const r = await telegramTest();
      setTgMsg(r.ok ? "Mensaje de prueba enviado a Telegram." : "No se pudo enviar (revisa la configuración).");
    } catch (e) {
      setTgMsg(e.message);
    }
  };

  const onAlertTest = async () => {
    setAlertMsg("");
    try {
      const r = await alertTest();
      setAlertMsg(r.ok ? "Aviso de prueba enviado al bot de incidencias." : "No se pudo enviar (revisa la configuración).");
    } catch (e) {
      setAlertMsg(e.message);
    }
  };

  const onReindex = async () => {
    setReindexMsg("");
    setReindexing(true);
    try {
      const r = await reindexAssistant();
      if (r.busy) {
        setReindexMsg(r.output || "Ya hay una reindexación en curso.");
        return;
      }
      setReindexMsg("Reindexando… (puede tardar varios minutos)");
      for (let i = 0; i < 200; i++) {
        await new Promise((resolve) => setTimeout(resolve, 3000));
        const st = await getReindexStatus();
        if (!st.running) {
          setReindexMsg(
            st.ok
              ? "Asistente reindexado correctamente."
              : `Terminó con avisos:\n${String(st.output || "").trim().split("\n").slice(-3).join("\n")}`,
          );
          return;
        }
        const last = String(st.output || "").trim().split("\n").slice(-1)[0];
        setReindexMsg(`Reindexando…${last ? ` ${last}` : ""}`);
      }
      setReindexMsg("La reindexación sigue en curso; puedes consultar el estado más tarde.");
    } catch (e) {
      setReindexMsg(e.message);
    } finally {
      setReindexing(false);
    }
  };

  const svc = s?.services || {};
  const services = [
    ["Web / medios", svc.media?.up],
    ["Asistente (chat)", svc.chat?.up],
    ["n8n", svc.n8n?.up],
    ["OpenWA (WhatsApp)", svc.openwa?.up],
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <BackButton fallback="/admin" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Estado del sistema</h1>
        <button type="button" className="btn btn-outline" onClick={load}>
          <i className="ri-refresh-line" /> Actualizar
        </button>
      </div>
      <p className="mt-2 mb-6 text-gray-600 dark:text-gray-400">
        Comprobación rápida de servicios, conexión de WhatsApp, tokens de redes y automatizaciones.
      </p>
      <Flash error={error} />
      {!s && !error && <p className="text-gray-400">Comprobando…</p>}

      {s && (
        <>
          <div className="card p-6">
            <h2 className="mb-3 text-lg">Servicios</h2>
            <div className="flex flex-wrap gap-2">
              {services.map(([label, ok]) => (
                <Dot key={label} ok={ok} label={label} />
              ))}
            </div>
          </div>

          <div className="card mt-4 p-6">
            <h2 className="mb-3 text-lg">WhatsApp</h2>
            <Dot
              ok={s.whatsapp?.status === "ready"}
              label={s.whatsapp?.configured === false ? "Sin configurar" : s.whatsapp?.status === "ready" ? `Conectado${s.whatsapp?.phone ? ` (${s.whatsapp.phone})` : ""}` : `Estado: ${s.whatsapp?.status || "—"}`}
            />
          </div>

          <div className="card mt-4 p-6">
            <h2 className="mb-3 text-lg">Tokens de redes</h2>
            <div className="flex flex-wrap gap-2">
              <Dot ok={s.tokens?.facebook} label="Facebook" />
              <Dot ok={s.tokens?.instagram} label="Instagram" />
              <Dot ok={s.tokens?.youtube} label="YouTube" />
            </div>
          </div>

          <div className="card mt-4 p-6">
            <h2 className="mb-3 text-lg">Avisos por Telegram</h2>
            <p className="mb-2 text-sm text-gray-600 dark:text-gray-400">
              El bot de operaciones responde a comandos; el bot de incidencias avisa solo de fallos de la web y de WhatsApp.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Dot ok={s.telegram} label={`Bot de operaciones: ${s.telegram ? "configurado" : "no configurado"}`} />
              {s.telegram && (
                <button type="button" className="btn btn-outline" onClick={onTelegramTest}>
                  <i className="ri-send-plane-line" /> Enviar prueba
                </button>
              )}
            </div>
            {tgMsg && <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{tgMsg}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Dot ok={s.alertTelegram} label={`Bot de incidencias: ${s.alertTelegram ? "configurado" : "no configurado"}`} />
              {s.alertTelegram && (
                <button type="button" className="btn btn-outline" onClick={onAlertTest}>
                  <i className="ri-send-plane-line" /> Enviar prueba
                </button>
              )}
            </div>
            {alertMsg && <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{alertMsg}</p>}
          </div>

          <div className="card mt-4 p-6">
            <h2 className="mb-3 text-lg">Base de conocimiento (asistente)</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Actualiza lo que sabe el chat (lugares, información, actividades, festividades y <b>eventos</b>).
              Ejecútalo tras añadir contenido o eventos nuevos.
            </p>
            <button type="button" className="btn btn-primary mt-3" disabled={reindexing} onClick={onReindex}>
              <i className="ri-refresh-line" /> {reindexing ? "Reindexando… (puede tardar un poco)" : "Reindexar asistente"}
            </button>
            {reindexMsg && <p className="mt-2 whitespace-pre-wrap text-sm text-gray-600 dark:text-gray-300">{reindexMsg}</p>}
          </div>

          <div className="card mt-4 p-6">
            <h2 className="mb-3 text-lg">Automatizaciones</h2>
            <ul className="divide-y divide-gray-100 text-sm dark:divide-gray-800">
              {(s.automations || []).map((a) => (
                <li key={a.key} className="flex items-center justify-between gap-3 py-2">
                  <span className="truncate text-gray-700 dark:text-gray-200">
                    <i className={a.enabled ? "ri-play-circle-line text-emerald-600" : "ri-pause-circle-line text-gray-400"} />{" "}
                    {a.label}
                  </span>
                  <span className="shrink-0 text-xs text-gray-400">
                    {a.last_run ? `Última: ${new Date(a.last_run).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" })}` : "Nunca"}
                  </span>
                </li>
              ))}
              {(s.automations || []).length === 0 && <li className="py-2 text-gray-400">Sin datos.</li>}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
