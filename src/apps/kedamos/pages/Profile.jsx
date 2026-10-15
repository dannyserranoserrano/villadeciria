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
  const { user, profile, refreshProfile, updatePassword, signOut } = useAuth();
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
