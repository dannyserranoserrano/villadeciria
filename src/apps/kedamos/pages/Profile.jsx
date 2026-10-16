import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { updateProfile } from "@/lib/api";
import { getMySubscription, getMyPushSubscription, setSubscription } from "@/lib/siteApi";
import { deleteAccount, notifyPasswordChanged } from "@/lib/media";
import { disablePush, enablePush, pushSupported } from "@/lib/push";
import BackButton from "@/components/layout/BackButton";
import { useAuth } from "@/lib/authContext";
import Collapsible from "@/components/site/Collapsible";
import PasswordInput from "@/components/site/PasswordInput";

export default function Profile() {
  const { user, profile, refreshProfile, updatePassword, signOut, mfaListFactors, mfaEnroll, mfaChallengeAndVerify, mfaUnenroll } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", surname: "", city: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pw, setPw] = useState({ current: "", password: "", confirm: "" });
  const [pwMsg, setPwMsg] = useState("");
  const [pwErr, setPwErr] = useState("");
  const [prefs, setPrefs] = useState({
    enabled: false,
    event_notices: true,
    new_activities: true,
    new_gallery: true,
    reminders: true,
  });
  const [subMsg, setSubMsg] = useState("");
  const [pushOn, setPushOn] = useState(false);
  const [pushMsg, setPushMsg] = useState("");
  const [deleteMsg, setDeleteMsg] = useState("");
  const [mfa, setMfa] = useState({ loading: true, factor: null });
  const [mfaEnrollData, setMfaEnrollData] = useState(null);
  const [mfaCode, setMfaCode] = useState("");
  const [mfaMsg, setMfaMsg] = useState("");
  const [mfaErr, setMfaErr] = useState("");
  const [mfaBusy, setMfaBusy] = useState(false);

  useEffect(() => {
    if (profile) {
      setForm({
        name: profile.name ?? "",
        surname: profile.surname ?? "",
        city: profile.city ?? "",
      });
    }
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    getMySubscription(user.id)
      .then((s) => {
        if (s) {
          setPrefs({
            enabled: !!s.enabled,
            event_notices: s.event_notices ?? true,
            new_activities: s.new_activities ?? true,
            new_gallery: s.new_gallery ?? true,
            reminders: s.reminders ?? true,
          });
        }
      })
      .catch(() => {});
  }, [user]);

  const savePrefs = async (next) => {
    setPrefs(next);
    setSubMsg("");
    try {
      await setSubscription({ user_id: user.id, email: user.email, ...next });
      setSubMsg("Preferencias guardadas.");
    } catch (err) {
      setSubMsg(err.message);
    }
  };

  const togglePref = (key) => savePrefs({ ...prefs, [key]: !prefs[key] });

  useEffect(() => {
    if (!user) return;
    getMyPushSubscription(user.id)
      .then((s) => setPushOn(!!s))
      .catch(() => {});
  }, [user]);

  // Estado del 2FA (solo propietario).
  useEffect(() => {
    if (!profile || profile.role !== 2) return;
    mfaListFactors()
      .then((d) => {
        const factor = (d?.totp || []).find((f) => f.status === "verified") || null;
        setMfa({ loading: false, factor });
      })
      .catch(() => setMfa({ loading: false, factor: null }));
  }, [profile, mfaListFactors]);

  const startEnroll = async () => {
    setMfaErr("");
    setMfaMsg("");
    setMfaBusy(true);
    try {
      setMfaEnrollData(await mfaEnroll());
    } catch (err) {
      setMfaErr(err.message);
    } finally {
      setMfaBusy(false);
    }
  };

  const confirmEnroll = async (e) => {
    e.preventDefault();
    setMfaErr("");
    setMfaMsg("");
    setMfaBusy(true);
    try {
      await mfaChallengeAndVerify(mfaCode.trim(), mfaEnrollData.id);
      setMfa({ loading: false, factor: { id: mfaEnrollData.id, status: "verified" } });
      setMfaEnrollData(null);
      setMfaCode("");
      setMfaMsg("Verificación en dos pasos activada.");
    } catch (err) {
      setMfaErr(err.message);
    } finally {
      setMfaBusy(false);
    }
  };

  const disableMfa = async () => {
    if (!window.confirm("¿Desactivar la verificación en dos pasos?")) return;
    setMfaErr("");
    setMfaMsg("");
    setMfaBusy(true);
    try {
      await mfaUnenroll(mfa.factor.id);
      setMfa({ loading: false, factor: null });
      setMfaMsg("Verificación en dos pasos desactivada.");
    } catch (err) {
      setMfaErr(err.message);
    } finally {
      setMfaBusy(false);
    }
  };

  const togglePush = async () => {
    setPushMsg("");
    try {
      if (pushOn) {
        await disablePush(user.id);
        setPushOn(false);
        setPushMsg("Notificaciones push desactivadas.");
      } else {
        await enablePush(user.id);
        setPushOn(true);
        setPushMsg("Notificaciones push activadas.");
      }
    } catch (err) {
      setPushMsg(err.message);
    }
  };

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    try {
      await updateProfile(user.id, form);
      await refreshProfile();
      setMessage("Datos actualizados.");
    } catch (err) {
      setError(err.message);
    }
  };

  const onChangePassword = async (e) => {
    e.preventDefault();
    setPwMsg("");
    setPwErr("");
    if (!pw.current) return setPwErr("Introduce tu contraseña actual.");
    if (pw.password.length < 6) return setPwErr("La nueva contraseña debe tener al menos 6 caracteres.");
    if (pw.password !== pw.confirm) return setPwErr("Las contraseñas nuevas no coinciden.");
    try {
      // La contraseña actual se envía en la propia llamada (Supabase la exige).
      await updatePassword(pw.current, pw.password);
      notifyPasswordChanged().catch(() => {});
      setPw({ current: "", password: "", confirm: "" });
      setPwMsg("Contraseña cambiada.");
    } catch (err) {
      const msg = /current password/i.test(err.message || "")
        ? "La contraseña actual no es correcta."
        : err.message;
      setPwErr(msg);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteMsg("");
    if (!window.confirm("¿Seguro que quieres eliminar tu cuenta? Esta acción NO se puede deshacer.")) return;
    const typed = window.prompt('Para confirmar, escribe exactamente: ELIMINAR');
    if (typed !== "ELIMINAR") {
      setDeleteMsg("Cancelado: no se ha eliminado la cuenta.");
      return;
    }
    try {
      await deleteAccount();
      await signOut();
      navigate("/");
    } catch (err) {
      setDeleteMsg(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <BackButton />
      <h1 className="mb-6 text-3xl">Mi perfil</h1>

      <div className="space-y-4">
        <Collapsible title="Datos personales" icon="ri-user-3-line">
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="label">Email</label>
              <input className="input bg-gray-100 dark:bg-gray-700" value={user?.email ?? ""} disabled />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="name">Nombre</label>
                <input id="name" name="name" className="input" value={form.name} onChange={onChange} />
              </div>
              <div>
                <label className="label" htmlFor="surname">Apellido</label>
                <input id="surname" name="surname" className="input" value={form.surname} onChange={onChange} />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="city">Ciudad</label>
              <input id="city" name="city" className="input" value={form.city} onChange={onChange} />
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Rol: {profile?.role === 2 ? "Propietario" : profile?.role === 1 ? "Administrador" : "Usuario"}
            </p>
            {message && <p className="text-sm text-emerald-600">{message}</p>}
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button type="submit" className="btn btn-primary">Guardar</button>
          </form>
        </Collapsible>

        <Collapsible title="Cambiar contraseña" icon="ri-lock-password-line">
          <form onSubmit={onChangePassword} className="space-y-4">
            <div>
              <label className="label" htmlFor="current">Contraseña actual</label>
              <PasswordInput id="current" name="current"
                value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="password">Nueva contraseña</label>
                <PasswordInput id="password" name="password"
                  value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} />
              </div>
              <div>
                <label className="label" htmlFor="confirm">Repetir</label>
                <PasswordInput id="confirm" name="confirm"
                  value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
              </div>
            </div>
            {pwMsg && <p className="text-sm text-emerald-600">{pwMsg}</p>}
            {pwErr && <p className="text-sm text-red-600">{pwErr}</p>}
            <button type="submit" className="btn btn-outline">Cambiar contraseña</button>
          </form>
        </Collapsible>

        {profile?.role === 2 && (
          <Collapsible title="Verificación en dos pasos (2FA)" icon="ri-shield-keyhole-line">
            <div className="space-y-3">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Capa extra de seguridad. Necesitarás una app de autenticación (Google Authenticator, Authy…).
              </p>
              <p className="rounded bg-amber-50 p-2 text-xs text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">
                <i className="ri-alert-line" /> No hay códigos de recuperación: guarda la <b>clave secreta</b> en un
                lugar seguro. Si pierdes la app, el acceso se restablece desde el panel de Supabase.
              </p>
              {mfa.loading ? (
                <p className="text-sm text-gray-400">Cargando…</p>
              ) : mfa.factor ? (
                <>
                  <p className="text-sm text-emerald-600">2FA activado.</p>
                  <button type="button" className="btn btn-outline" disabled={mfaBusy} onClick={disableMfa}>
                    Desactivar 2FA
                  </button>
                </>
              ) : mfaEnrollData ? (
                <form onSubmit={confirmEnroll} className="space-y-3">
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    1) Escanea el código con tu app y 2) escribe el código que genera.
                  </p>
                  {mfaEnrollData.totp?.qr_code && (
                    <img src={mfaEnrollData.totp.qr_code} alt="QR 2FA" className="h-40 w-40 rounded bg-white p-2" />
                  )}
                  {mfaEnrollData.totp?.secret && (
                    <p className="break-all text-xs text-gray-500 dark:text-gray-400">
                      Clave manual: <span className="font-mono">{mfaEnrollData.totp.secret}</span>
                    </p>
                  )}
                  <input
                    className="input"
                    inputMode="numeric"
                    placeholder="Código de 6 dígitos"
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value)}
                    data-testid="mfa-enroll-code"
                  />
                  <div className="flex gap-2">
                    <button type="submit" className="btn btn-primary" disabled={mfaBusy || mfaCode.trim().length < 6}>
                      Activar
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => {
                        setMfaEnrollData(null);
                        setMfaCode("");
                      }}
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              ) : (
                <button type="button" className="btn btn-primary" disabled={mfaBusy} onClick={startEnroll}>
                  <i className="ri-shield-keyhole-line" /> Activar 2FA
                </button>
              )}
              {mfaMsg && <p className="text-sm text-emerald-600">{mfaMsg}</p>}
              {mfaErr && <p className="text-sm text-red-600">{mfaErr}</p>}
            </div>
          </Collapsible>
        )}

        <Collapsible title="Avisos por email" icon="ri-mail-line">
          <div className="space-y-3">
            <label className="flex cursor-pointer items-center gap-3">
              <input type="checkbox" className="h-5 w-5" checked={prefs.enabled} onChange={() => togglePref("enabled")} />
              <span className="text-gray-700 dark:text-gray-300">Quiero recibir correos de Villa de Ciria.</span>
            </label>
            <div className={`space-y-2 pl-8 ${prefs.enabled ? "" : "opacity-50"}`}>
              {[
                ["event_notices", "Avisos de nuevos eventos"],
                ["new_activities", "Nuevas actividades"],
                ["new_gallery", "Nuevas galerías / categorías"],
                ["reminders", "Recordatorios (día antes del evento)"],
              ].map(([k, label]) => (
                <label key={k} className="flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    className="h-4 w-4"
                    checked={prefs[k]}
                    disabled={!prefs.enabled}
                    onChange={() => togglePref(k)}
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">{label}</span>
                </label>
              ))}
            </div>
            {subMsg && <p className="text-sm text-emerald-600">{subMsg}</p>}
          </div>
        </Collapsible>

        {pushSupported() && (
          <Collapsible title="Notificaciones push" icon="ri-notification-3-line">
            <div className="space-y-3">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Recibe avisos en el móvil aunque no tengas la web abierta (requiere tener instalada la app).
              </p>
              <button className={pushOn ? "btn btn-outline" : "btn btn-primary"} onClick={togglePush}>
                {pushOn ? "Desactivar notificaciones push" : "Activar notificaciones push"}
              </button>
              {pushMsg && <p className="text-sm text-emerald-600">{pushMsg}</p>}
            </div>
          </Collapsible>
        )}

        <Collapsible title="Eliminar mi cuenta" icon="ri-delete-bin-6-line">
          <div className="space-y-3">
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Si eliminas tu cuenta <b>no podrás volver a entrar</b>. Tus eventos y demás contenido
              se conservarán en la web, pero aparecerán como <b>«Usuario eliminado»</b>.
            </p>
            <button type="button" className="btn btn-danger" onClick={handleDeleteAccount}>
              <i className="ri-delete-bin-6-line" /> Eliminar mi cuenta definitivamente
            </button>
            {deleteMsg && <p className="text-sm text-red-600 dark:text-red-400">{deleteMsg}</p>}
          </div>
        </Collapsible>
      </div>
    </div>
  );
}
